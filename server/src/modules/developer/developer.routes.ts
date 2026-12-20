import { Router } from 'express';
import multer from 'multer';
import { GameFileKind, GameStatus, PayoutStatus } from '@prisma/client';
import { prisma, serializeJson } from '../../config/prisma';
import { env } from '../../config/env';
import { uploadObject } from '../../config/storage';
import { authenticate } from '../../middleware/auth';
import { requireRole, requireVerifiedEmail } from '../../middleware/requireRole';
import { uploadLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { decryptJson, encryptJson, generateOpaqueToken, sha256Hex } from '../../utils/crypto';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../utils/errors';
import { generateUniqueSlug } from '../../utils/slug';
import { validateGameZip } from '../../services/zipValidator';
import {
  validateAndNormalizeCover,
  validateAndNormalizeScreenshot,
  validateAndNormalizeThumbnail,
} from '../../services/imageValidator';
import { getDeveloperAvailableBalanceCents } from '../../services/revenueService';
import {
  createGameSchema,
  requestPayoutSchema,
  rollbackSchema,
  updateGameSchema,
  updateProfileSchema,
  uploadVersionSchema,
} from './developer.schemas';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_ZIP_UPLOAD_BYTES,
    files: 8,
  },
});

router.use(authenticate, requireRole('DEVELOPER', 'ADMIN'));

async function ensureDeveloperProfile(userId: string) {
  let profile = await prisma.developerProfile.findUnique({ where: { userId } });
  if (!profile) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
    const studioName = `${user?.username ?? 'creator'} Studio`;
    const studioSlug = await generateUniqueSlug(studioName, async (cand) => {
      const hit = await prisma.developerProfile.findUnique({ where: { studioSlug: cand }, select: { id: true } });
      return Boolean(hit);
    });
    profile = await prisma.developerProfile.create({
      data: {
        userId,
        studioName,
        studioSlug,
        revenueSharePercent: env.DEFAULT_REVENUE_SHARE_PERCENT,
      },
    });
  }
  return profile;
}

function maskDestination(method: string, details: { accountIdentifier?: string } | null): string {
  const id = details?.accountIdentifier ?? '';
  if (!id) return `${method} account`;
  const visible = id.length > 4 ? id.slice(-4) : id;
  return `${method} (••••${visible})`;
}

// Studio Profile (encrypts payoutDetails with AES-256-GCM before saving)
router.get('/profile', async (req, res, next) => {
  try {
    const profile = await ensureDeveloperProfile(req.user!.id);
    let payoutSummary: { accountHolder: string; maskedIdentifier: string } | null = null;
    if (profile.payoutDetails) {
      try {
        const decrypted = decryptJson<{ accountHolder?: string; accountIdentifier?: string }>(profile.payoutDetails);
        const id = decrypted.accountIdentifier ?? '';
        payoutSummary = {
          accountHolder: decrypted.accountHolder ?? '',
          maskedIdentifier: id.length > 4 ? `••••${id.slice(-4)}` : '••••',
        };
      } catch {
        payoutSummary = null;
      }
    }

    const { payoutDetails: _encrypted, ...safeProfile } = profile;
    res.json(serializeJson({ profile: safeProfile, payoutSummary }));
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', validate({ body: updateProfileSchema }), async (req, res, next) => {
  try {
    const profile = await ensureDeveloperProfile(req.user!.id);
    const data: Record<string, unknown> = {};

    if (req.body.studioName !== undefined) {
      data.studioName = req.body.studioName;
    }
    if (req.body.bio !== undefined) data.bio = req.body.bio;
    if (req.body.websiteUrl !== undefined) data.websiteUrl = req.body.websiteUrl || null;
    if (req.body.supportEmail !== undefined) data.supportEmail = req.body.supportEmail || null;
    if (req.body.twitterUrl !== undefined) data.twitterUrl = req.body.twitterUrl || null;
    if (req.body.discordUrl !== undefined) data.discordUrl = req.body.discordUrl || null;
    if (req.body.payoutMethod !== undefined) data.payoutMethod = req.body.payoutMethod;
    if (req.body.payoutDetails !== undefined) {
      data.payoutDetails = encryptJson(req.body.payoutDetails);
    }

    const updated = await prisma.developerProfile.update({
      where: { id: profile.id },
      data,
    });

    const { payoutDetails: _encrypted, ...safeProfile } = updated;
    res.json(serializeJson({ profile: safeProfile, hasPayoutDetails: Boolean(updated.payoutDetails) }));
  } catch (err) {
    next(err);
  }
});

// Developer Games CRUD & Upload Pipeline
router.get('/games', async (req, res, next) => {
  try {
    const games = await prisma.game.findMany({
      where: { developerId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        activeVersion: { select: { id: true, versionNumber: true, createdAt: true } },
        _count: { select: { versions: true, comments: true, plays: true } },
      },
    });
    res.json(serializeJson({ games: games.map(({ sdkTokenHash: _h, ...g }) => g) }));
  } catch (err) {
    next(err);
  }
});

router.post(
  '/games',
  uploadLimiter,
  upload.fields([
    { name: 'zip', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
    { name: 'screenshots', maxCount: 5 },
  ]),
  async (req, res, next) => {
    try {
      const body = createGameSchema.parse(
        typeof req.body.tagSlugs === 'string'
          ? { ...req.body, tagSlugs: JSON.parse(req.body.tagSlugs) }
          : req.body,
      );

      const category = await prisma.category.findUnique({ where: { id: body.categoryId } });
      if (!category) throw new BadRequestError('Selected category does not exist.');

      const filesMap = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
      const zipFile = filesMap.zip?.[0];
      const thumbFile = filesMap.thumbnail?.[0];
      const coverFile = filesMap.cover?.[0];
      const screenshotFiles = filesMap.screenshots ?? [];

      if (!zipFile) throw new BadRequestError('Game build ZIP file (field "zip") is required.');
      if (!thumbFile) throw new BadRequestError('Thumbnail image 512x512 (field "thumbnail") is required.');

      // 1. Validate ZIP structure, extensions, ZIP-bomb guards, index.html
      const validatedZip = validateGameZip(zipFile.buffer);
      // 2. Validate & normalize images with sharp
      const validatedThumb = await validateAndNormalizeThumbnail(thumbFile.buffer);
      const validatedCover = coverFile ? await validateAndNormalizeCover(coverFile.buffer) : null;
      const validatedScreenshots = await Promise.all(
        screenshotFiles.map((sf) => validateAndNormalizeScreenshot(sf.buffer)),
      );

      const slug = await generateUniqueSlug(body.title, async (cand) => {
        const hit = await prisma.game.findUnique({ where: { slug: cand }, select: { id: true } });
        return Boolean(hit);
      });

      const storagePrefix = `games/${slug}/${body.version}`;
      const assetPrefix = `games/${slug}/assets`;

      // 3. Upload thumbnail, cover, screenshots to S3/R2
      const thumbUpload = await uploadObject({
        key: `${assetPrefix}/thumbnail.${validatedThumb.extension}`,
        body: validatedThumb.buffer,
        contentType: validatedThumb.mimeType,
      });

      const coverUpload = validatedCover
        ? await uploadObject({
            key: `${assetPrefix}/cover.${validatedCover.extension}`,
            body: validatedCover.buffer,
            contentType: validatedCover.mimeType,
          })
        : null;

      const uploadedScreenshots = await Promise.all(
        validatedScreenshots.map((shot, idx) =>
          uploadObject({
            key: `${assetPrefix}/screenshot-${Date.now()}-${idx}.${shot.extension}`,
            body: shot.buffer,
            contentType: shot.mimeType,
          }),
        ),
      );

      // 4. Upload extracted game build files under versioned prefix
      const uploadedGameFiles = await Promise.all(
        validatedZip.files.map((f) =>
          uploadObject({
            key: `${storagePrefix}/${f.relativePath}`,
            body: f.buffer,
            contentType: f.mimeType,
            cacheControl: f.isIndexHtml ? 'public, max-age=300' : 'public, max-age=31536000, immutable',
          }).then((resUpload) => ({ ...f, ...resUpload })),
        ),
      );

      const indexEntry = uploadedGameFiles.find((f) => f.isIndexHtml)!;
      const rawSdkToken = `gw_sdk_${generateOpaqueToken(24)}`;
      const sdkTokenHash = sha256Hex(rawSdkToken);

      // 5. Persist Game, GameVersion, GameFile, GameScreenshot, GameTag rows
      const created = await prisma.$transaction(async (tx) => {
        const game = await tx.game.create({
          data: {
            developerId: req.user!.id,
            categoryId: body.categoryId,
            title: body.title,
            slug,
            shortDescription: body.shortDescription ?? null,
            description: body.description,
            controlsText: body.controlsText ?? null,
            thumbnailUrl: thumbUpload.publicUrl,
            coverImageUrl: coverUpload?.publicUrl ?? null,
            status: GameStatus.DRAFT,
            version: body.version,
            gameUrl: indexEntry.publicUrl,
            width: body.width,
            height: body.height,
            orientation: body.orientation,
            mobileSupported: body.mobileSupported,
            multiplayer: body.multiplayer,
            usesSdk: validatedZip.hasSdkReference,
            sdkTokenHash,
          },
        });

        const version = await tx.gameVersion.create({
          data: {
            gameId: game.id,
            versionNumber: body.version,
            storagePrefix,
            entryUrl: indexEntry.publicUrl,
            zipSizeBytes: validatedZip.zipSizeBytes,
            fileCount: validatedZip.fileCount,
            changelog: body.changelog ?? 'Initial upload.',
            checksum: validatedZip.checksum,
            uploadedById: req.user!.id,
          },
        });

        await tx.game.update({
          where: { id: game.id },
          data: { activeVersionId: version.id },
        });

        await tx.gameFile.createMany({
          data: [
            {
              gameId: game.id,
              versionId: version.id,
              kind: GameFileKind.THUMBNAIL,
              path: 'thumbnail.webp',
              storageKey: thumbUpload.storageKey,
              publicUrl: thumbUpload.publicUrl,
              mimeType: validatedThumb.mimeType,
              sizeBytes: validatedThumb.buffer.length,
            },
            ...uploadedGameFiles.map((f) => ({
              gameId: game.id,
              versionId: version.id,
              kind: f.isIndexHtml ? GameFileKind.INDEX_HTML : GameFileKind.GAME_ASSET,
              path: f.relativePath,
              storageKey: f.storageKey,
              publicUrl: f.publicUrl,
              mimeType: f.mimeType,
              sizeBytes: f.sizeBytes,
              sha256: f.sha256,
            })),
          ],
        });

        if (uploadedScreenshots.length > 0) {
          await tx.gameScreenshot.createMany({
            data: uploadedScreenshots.map((shot, idx) => ({
              gameId: game.id,
              imageUrl: shot.publicUrl,
              storageKey: shot.storageKey,
              sortOrder: idx,
            })),
          });
        }

        if (body.tagSlugs?.length) {
          const tags = await tx.tag.findMany({ where: { slug: { in: body.tagSlugs } } });
          if (tags.length > 0) {
            await tx.gameTag.createMany({
              data: tags.map((t) => ({ gameId: game.id, tagId: t.id })),
              skipDuplicates: true,
            });
          }
        }

        return game;
      });

      res.status(201).json({
        game: { ...created, sdkTokenHash: undefined },
        // Returned once on creation so the developer can save it safely.
        sdkToken: rawSdkToken,
      });
    } catch (err) {
      next(err);
    }
  },
);

router.get('/games/:gameId', async (req, res, next) => {
  try {
    const game = await prisma.game.findUnique({
      where: { id: req.params.gameId },
      include: {
        category: true,
        tags: { include: { tag: true } },
        screenshots: { orderBy: { sortOrder: 'asc' } },
        versions: { orderBy: { createdAt: 'desc' } },
        activeVersion: true,
      },
    });
    if (!game) throw new NotFoundError('Game not found.');
    if (game.developerId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new ForbiddenError('You do not own this game.');
    }

    const { sdkTokenHash: _h, ...safeGame } = game;
    res.json(serializeJson({ game: safeGame }));
  } catch (err) {
    next(err);
  }
});

router.patch('/games/:gameId', validate({ body: updateGameSchema }), async (req, res, next) => {
  try {
    const existing = await prisma.game.findUnique({ where: { id: req.params.gameId } });
    if (!existing) throw new NotFoundError('Game not found.');
    if (existing.developerId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new ForbiddenError('You do not own this game.');
    }

    const { tagSlugs, ...fields } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const game = await tx.game.update({
        where: { id: existing.id },
        data: fields,
      });

      if (tagSlugs) {
        await tx.gameTag.deleteMany({ where: { gameId: existing.id } });
        const tags = await tx.tag.findMany({ where: { slug: { in: tagSlugs } } });
        if (tags.length > 0) {
          await tx.gameTag.createMany({
            data: tags.map((t) => ({ gameId: existing.id, tagId: t.id })),
            skipDuplicates: true,
          });
        }
      }
      return game;
    });

    const { sdkTokenHash: _h, ...safeGame } = updated;
    res.json(serializeJson({ game: safeGame }));
  } catch (err) {
    next(err);
  }
});

router.post('/games/:gameId/submit', requireVerifiedEmail, async (req, res, next) => {
  try {
    const game = await prisma.game.findUnique({ where: { id: req.params.gameId } });
    if (!game) throw new NotFoundError('Game not found.');
    if (game.developerId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new ForbiddenError('You do not own this game.');
    }
    if (!game.activeVersionId) {
      throw new BadRequestError('Upload a valid HTML5 game build before submitting for review.');
    }
    if (game.status !== GameStatus.DRAFT && game.status !== GameStatus.REJECTED && game.status !== GameStatus.UNPUBLISHED) {
      throw new ConflictError(`Game cannot be submitted while status is ${game.status}.`);
    }

    const updated = await prisma.game.update({
      where: { id: game.id },
      data: { status: GameStatus.PENDING, rejectionReason: null },
    });

    const { sdkTokenHash: _h, ...safeGame } = updated;
    res.json(serializeJson({ game: safeGame }));
  } catch (err) {
    next(err);
  }
});

router.post(
  '/games/:gameId/versions',
  uploadLimiter,
  upload.single('zip'),
  async (req, res, next) => {
    try {
      const body = uploadVersionSchema.parse(req.body);
      const game = await prisma.game.findUnique({ where: { id: req.params.gameId } });
      if (!game) throw new NotFoundError('Game not found.');
      if (game.developerId !== req.user!.id && req.user!.role !== 'ADMIN') {
        throw new ForbiddenError('You do not own this game.');
      }
      if (!req.file) throw new BadRequestError('ZIP file (field "zip") is required.');

      const dup = await prisma.gameVersion.findUnique({
        where: { gameId_versionNumber: { gameId: game.id, versionNumber: body.versionNumber } },
      });
      if (dup) throw new ConflictError(`Version ${body.versionNumber} already exists for this game.`);

      const validatedZip = validateGameZip(req.file.buffer);
      const storagePrefix = `games/${game.slug}/${body.versionNumber}`;

      const uploadedFiles = await Promise.all(
        validatedZip.files.map((f) =>
          uploadObject({
            key: `${storagePrefix}/${f.relativePath}`,
            body: f.buffer,
            contentType: f.mimeType,
            cacheControl: f.isIndexHtml ? 'public, max-age=300' : 'public, max-age=31536000, immutable',
          }).then((resUpload) => ({ ...f, ...resUpload })),
        ),
      );
      const indexEntry = uploadedFiles.find((f) => f.isIndexHtml)!;

      const version = await prisma.$transaction(async (tx) => {
        const v = await tx.gameVersion.create({
          data: {
            gameId: game.id,
            versionNumber: body.versionNumber,
            storagePrefix,
            entryUrl: indexEntry.publicUrl,
            zipSizeBytes: validatedZip.zipSizeBytes,
            fileCount: validatedZip.fileCount,
            changelog: body.changelog ?? null,
            checksum: validatedZip.checksum,
            uploadedById: req.user!.id,
          },
        });

        await tx.gameFile.createMany({
          data: uploadedFiles.map((f) => ({
            gameId: game.id,
            versionId: v.id,
            kind: f.isIndexHtml ? GameFileKind.INDEX_HTML : GameFileKind.GAME_ASSET,
            path: f.relativePath,
            storageKey: f.storageKey,
            publicUrl: f.publicUrl,
            mimeType: f.mimeType,
            sizeBytes: f.sizeBytes,
            sha256: f.sha256,
          })),
        });

        // Update Game.activeVersionId as the single source of truth
        await tx.game.update({
          where: { id: game.id },
          data: {
            activeVersionId: v.id,
            version: v.versionNumber,
            gameUrl: indexEntry.publicUrl,
            usesSdk: game.usesSdk || validatedZip.hasSdkReference,
          },
        });

        return v;
      });

      res.status(201).json({ version });
    } catch (err) {
      next(err);
    }
  },
);

router.post('/games/:gameId/rollback', validate({ body: rollbackSchema }), async (req, res, next) => {
  try {
    const game = await prisma.game.findUnique({ where: { id: req.params.gameId } });
    if (!game) throw new NotFoundError('Game not found.');
    if (game.developerId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new ForbiddenError('You do not own this game.');
    }

    const version = await prisma.gameVersion.findFirst({
      where: { id: req.body.versionId, gameId: game.id },
    });
    if (!version) throw new NotFoundError('Version not found for this game.');

    const updated = await prisma.game.update({
      where: { id: game.id },
      data: {
        activeVersionId: version.id,
        version: version.versionNumber,
        gameUrl: version.entryUrl,
      },
    });

    const { sdkTokenHash: _h, ...safeGame } = updated;
    res.json(serializeJson({ game: safeGame, activeVersion: version }));
  } catch (err) {
    next(err);
  }
});

router.post('/games/:gameId/sdk-token/rotate', async (req, res, next) => {
  try {
    const game = await prisma.game.findUnique({ where: { id: req.params.gameId } });
    if (!game) throw new NotFoundError('Game not found.');
    if (game.developerId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new ForbiddenError('You do not own this game.');
    }

    const rawSdkToken = `gw_sdk_${generateOpaqueToken(24)}`;
    await prisma.game.update({
      where: { id: game.id },
      data: { sdkTokenHash: sha256Hex(rawSdkToken) },
    });

    res.json({ sdkToken: rawSdkToken });
  } catch (err) {
    next(err);
  }
});

// Developer Dashboard Analytics (reads DailyGameStats & DailyDeveloperEarnings)
router.get('/dashboard', async (req, res, next) => {
  try {
    const profile = await ensureDeveloperProfile(req.user!.id);
    const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const games = await prisma.game.findMany({
      where: { developerId: req.user!.id },
      select: {
        id: true,
        title: true,
        status: true,
        playsCount: true,
        avgDurationSec: true,
        avgRating: true,
      },
    });
    const gameIds = games.map((g) => g.id);

    const [dailyStats, dailyEarnings, countryBreakdown, balances] = await Promise.all([
      gameIds.length > 0
        ? prisma.dailyGameStats.groupBy({
            by: ['date'],
            where: { gameId: { in: gameIds }, date: { gte: since } },
            _sum: { plays: true, uniquePlayers: true, totalDurationSec: true, revenueCents: true },
            orderBy: { date: 'asc' },
          })
        : [],
      prisma.dailyDeveloperEarnings.findMany({
        where: { developerProfileId: profile.id, date: { gte: since } },
        orderBy: { date: 'asc' },
      }),
      gameIds.length > 0
        ? prisma.play.groupBy({
            by: ['country'],
            where: { gameId: { in: gameIds }, startedAt: { gte: since }, country: { not: null } },
            _count: { id: true },
            orderBy: { _count: { id: 'desc' } },
            take: 10,
          })
        : [],
      getDeveloperAvailableBalanceCents(profile.id),
    ]);

    const totalPlays = games.reduce((sum, g) => sum + g.playsCount, 0);
    const avgDurationSec =
      games.length > 0 ? Math.round(games.reduce((sum, g) => sum + g.avgDurationSec, 0) / games.length) : 0;
    const avgRating =
      games.length > 0 ? Number((games.reduce((sum, g) => sum + g.avgRating, 0) / games.length).toFixed(2)) : 0;

    res.json(
      serializeJson({
        summary: {
          gamesCount: games.length,
          liveGamesCount: games.filter((g) => g.status === GameStatus.APPROVED).length,
          totalPlays,
          avgDurationSec,
          avgRating,
          revenueSharePercent: profile.revenueSharePercent,
          ...balances,
        },
        dailyStats: dailyStats.map((row) => ({
          date: row.date.toISOString().slice(0, 10),
          plays: row._sum.plays ?? 0,
          uniquePlayers: row._sum.uniquePlayers ?? 0,
          totalDurationSec: row._sum.totalDurationSec ?? 0,
          revenueCents: row._sum.revenueCents ?? 0n,
        })),
        dailyEarnings: dailyEarnings.map((row) => ({
          date: row.date.toISOString().slice(0, 10),
          grossCents: row.grossCents,
          developerShareCents: row.developerShareCents,
          platformShareCents: row.platformShareCents,
        })),
        countries: countryBreakdown.map((c) => ({
          country: c.country ?? 'XX',
          plays: c._count.id,
        })),
      }),
    );
  } catch (err) {
    next(err);
  }
});

// Earnings & Payout Requests
router.get('/earnings', async (req, res, next) => {
  try {
    const profile = await ensureDeveloperProfile(req.user!.id);
    const [balances, events, payouts, minSetting] = await Promise.all([
      getDeveloperAvailableBalanceCents(profile.id),
      prisma.revenueEvent.findMany({
        where: { developerProfileId: profile.id },
        orderBy: { occurredAt: 'desc' },
        take: 50,
        include: { game: { select: { title: true, slug: true } } },
      }),
      prisma.payout.findMany({
        where: { developerProfileId: profile.id },
        orderBy: { requestedAt: 'desc' },
      }),
      prisma.platformSetting.findUnique({ where: { key: 'min_payout_cents' } }),
    ]);

    const minPayoutCents =
      typeof minSetting?.value === 'number' ? minSetting.value : env.MIN_PAYOUT_CENTS;

    res.json(
      serializeJson({
        revenueSharePercent: profile.revenueSharePercent,
        minPayoutCents,
        balances,
        events,
        payouts,
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.post('/payouts', validate({ body: requestPayoutSchema }), async (req, res, next) => {
  try {
    const profile = await ensureDeveloperProfile(req.user!.id);
    if (!profile.payoutMethod || !profile.payoutDetails) {
      throw new BadRequestError('Add your payout details in Studio Profile before requesting a payout.');
    }

    const [minSetting, existingPending, balances] = await Promise.all([
      prisma.platformSetting.findUnique({ where: { key: 'min_payout_cents' } }),
      prisma.payout.findFirst({
        where: { developerProfileId: profile.id, status: PayoutStatus.PENDING },
      }),
      getDeveloperAvailableBalanceCents(profile.id),
    ]);

    if (existingPending) {
      throw new ConflictError('You already have a pending payout request. Wait for it to be processed.');
    }

    const minPayoutCents =
      typeof minSetting?.value === 'number' ? minSetting.value : env.MIN_PAYOUT_CENTS;
    if (req.body.amountCents < minPayoutCents) {
      throw new BadRequestError(`Minimum payout request is $${(minPayoutCents / 100).toFixed(2)}.`);
    }
    if (BigInt(req.body.amountCents) > balances.availableBalanceCents) {
      throw new BadRequestError('Requested payout exceeds your available balance.');
    }

    const decrypted = decryptJson<{ accountIdentifier?: string }>(profile.payoutDetails);
    const payout = await prisma.payout.create({
      data: {
        developerProfileId: profile.id,
        amountCents: req.body.amountCents,
        currency: 'USD',
        status: PayoutStatus.PENDING,
        method: profile.payoutMethod,
        destinationSummary: maskDestination(profile.payoutMethod, decrypted),
      },
    });

    res.status(201).json(serializeJson({ payout }));
  } catch (err) {
    next(err);
  }
});

export default router;
