import { Router } from 'express';
import { GameStatus, NotificationType, PayoutStatus, ReportStatus } from '@prisma/client';
import { prisma, serializeJson } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { slugify } from '../../utils/slug';
import { logAdminAction } from '../../services/auditService';
import { sendGameStatusEmail } from '../../services/emailService';
import { createNotification } from '../../services/notificationService';
import { rollupStatsForDate } from '../../services/rollupService';
import {
  adSlotSchema,
  banUserSchema,
  categorySchema,
  featuredOrderSchema,
  moderateCommentSchema,
  processPayoutSchema,
  resolveReportSchema,
  reviewGameSchema,
  settingUpdateSchema,
  verifyDeveloperSchema,
} from './admin.schemas';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

// Site Overview Analytics
router.get('/analytics', async (_req, res, next) => {
  try {
    const [
      usersCount,
      developersCount,
      liveGamesCount,
      pendingGamesCount,
      openReportsCount,
      pendingPayoutsCount,
      playsSum,
      revenueSum,
      dailyStats,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.developerProfile.count(),
      prisma.game.count({ where: { status: GameStatus.APPROVED } }),
      prisma.game.count({ where: { status: GameStatus.PENDING } }),
      prisma.report.count({ where: { status: ReportStatus.OPEN } }),
      prisma.payout.count({ where: { status: PayoutStatus.PENDING } }),
      prisma.game.aggregate({ _sum: { playsCount: true } }),
      prisma.revenueEvent.aggregate({
        _sum: { grossAmountCents: true, developerShareCents: true, platformShareCents: true },
      }),
      prisma.dailyGameStats.groupBy({
        by: ['date'],
        _sum: { plays: true, revenueCents: true },
        orderBy: { date: 'desc' },
        take: 30,
      }),
    ]);

    res.json(
      serializeJson({
        overview: {
          usersCount,
          developersCount,
          liveGamesCount,
          pendingGamesCount,
          openReportsCount,
          pendingPayoutsCount,
          totalPlays: playsSum._sum.playsCount ?? 0,
          grossRevenueCents: revenueSum._sum.grossAmountCents ?? 0,
          developerRevenueCents: revenueSum._sum.developerShareCents ?? 0,
          platformRevenueCents: revenueSum._sum.platformShareCents ?? 0,
        },
        daily: dailyStats
          .reverse()
          .map((d) => ({
            date: d.date.toISOString().slice(0, 10),
            plays: d._sum.plays ?? 0,
            revenueCents: d._sum.revenueCents ?? 0n,
          })),
      }),
    );
  } catch (err) {
    next(err);
  }
});

// Review Queue
router.get('/review-queue', async (req, res, next) => {
  try {
    const statusParam = typeof req.query.status === 'string' ? req.query.status : GameStatus.PENDING;
    const games = await prisma.game.findMany({
      where: { status: statusParam as GameStatus },
      orderBy: { updatedAt: 'asc' },
      include: {
        category: { select: { name: true, slug: true } },
        developer: {
          select: {
            id: true,
            username: true,
            email: true,
            developerProfile: { select: { studioName: true, isVerified: true } },
          },
        },
        activeVersion: true,
        screenshots: { orderBy: { sortOrder: 'asc' } },
      },
    });
    res.json(serializeJson({ games: games.map(({ sdkTokenHash: _h, ...g }) => g) }));
  } catch (err) {
    next(err);
  }
});

router.post('/games/:gameId/review', validate({ body: reviewGameSchema }), async (req, res, next) => {
  try {
    const game = await prisma.game.findUnique({
      where: { id: req.params.gameId },
      include: { developer: { select: { id: true, email: true } } },
    });
    if (!game) throw new NotFoundError('Game not found.');

    const { decision, reason } = req.body;
    if (decision === 'REJECT' && !reason) {
      throw new BadRequestError('Please provide a rejection reason for the developer.');
    }

    const nextStatus =
      decision === 'APPROVE'
        ? GameStatus.APPROVED
        : decision === 'REJECT'
          ? GameStatus.REJECTED
          : GameStatus.UNPUBLISHED;

    const updated = await prisma.game.update({
      where: { id: game.id },
      data: {
        status: nextStatus,
        rejectionReason: decision === 'APPROVE' ? null : reason ?? null,
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
        ...(decision === 'APPROVE' && !game.publishedAt ? { publishedAt: new Date() } : {}),
      },
    });

    const notifType =
      decision === 'APPROVE'
        ? NotificationType.GAME_APPROVED
        : decision === 'REJECT'
          ? NotificationType.GAME_REJECTED
          : NotificationType.GAME_UNPUBLISHED;

    await Promise.all([
      createNotification({
        userId: game.developer.id,
        type: notifType,
        title: `${game.title} — ${nextStatus}`,
        message:
          decision === 'APPROVE'
            ? 'Your game is now live on Games World!'
            : reason ?? `Your game status changed to ${nextStatus}.`,
        linkUrl: `/games/${game.id}`,
      }),
      sendGameStatusEmail(game.developer.email, game.title, nextStatus, reason),
      logAdminAction({
        actorId: req.user!.id,
        action: `GAME_${decision}`,
        entityType: 'Game',
        entityId: game.id,
        details: { title: game.title, reason: reason ?? null },
        ipAddress: req.ip,
      }),
    ]);

    const { sdkTokenHash: _h, ...safeGame } = updated;
    res.json(serializeJson({ game: safeGame }));
  } catch (err) {
    next(err);
  }
});

// Users & Developer Verification
router.get('/users', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { username: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        role: true,
        emailVerified: true,
        isBanned: true,
        banReason: true,
        createdAt: true,
        developerProfile: {
          select: { id: true, studioName: true, isVerified: true, revenueSharePercent: true },
        },
      },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:userId/ban', validate({ body: banUserSchema }), async (req, res, next) => {
  try {
    const updated = await prisma.user.update({
      where: { id: req.params.userId },
      data: {
        isBanned: req.body.isBanned,
        banReason: req.body.isBanned ? req.body.reason ?? 'Policy violation' : null,
        bannedAt: req.body.isBanned ? new Date() : null,
      },
      select: { id: true, email: true, username: true, isBanned: true, banReason: true },
    });

    await logAdminAction({
      actorId: req.user!.id,
      action: req.body.isBanned ? 'USER_BANNED' : 'USER_UNBANNED',
      entityType: 'User',
      entityId: updated.id,
      details: { reason: req.body.reason ?? null },
      ipAddress: req.ip,
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/developers/:profileId', validate({ body: verifyDeveloperSchema }), async (req, res, next) => {
  try {
    const updated = await prisma.developerProfile.update({
      where: { id: req.params.profileId },
      data: {
        isVerified: req.body.isVerified,
        ...(req.body.revenueSharePercent !== undefined
          ? { revenueSharePercent: req.body.revenueSharePercent }
          : {}),
      },
    });

    await logAdminAction({
      actorId: req.user!.id,
      action: 'DEVELOPER_UPDATED',
      entityType: 'DeveloperProfile',
      entityId: updated.id,
      details: req.body,
      ipAddress: req.ip,
    });

    const { payoutDetails: _enc, ...safe } = updated;
    res.json(serializeJson({ profile: safe }));
  } catch (err) {
    next(err);
  }
});

// Categories & Featured Ordering
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', validate({ body: categorySchema }), async (req, res, next) => {
  try {
    const category = await prisma.category.create({
      data: {
        ...req.body,
        slug: req.body.slug ? slugify(req.body.slug) : slugify(req.body.name),
      },
    });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'CATEGORY_CREATED',
      entityType: 'Category',
      entityId: category.id,
      details: { name: category.name },
      ipAddress: req.ip,
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:id', validate({ body: categorySchema.partial() }), async (req, res, next) => {
  try {
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: req.body,
    });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'CATEGORY_UPDATED',
      entityType: 'Category',
      entityId: category.id,
      details: req.body,
      ipAddress: req.ip,
    });
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

router.put('/featured', validate({ body: featuredOrderSchema }), async (req, res, next) => {
  try {
    await prisma.$transaction(
      req.body.items.map((item: { gameId: string; isFeatured: boolean; featuredOrder: number }) =>
        prisma.game.update({
          where: { id: item.gameId },
          data: { isFeatured: item.isFeatured, featuredOrder: item.featuredOrder },
        }),
      ),
    );
    await logAdminAction({
      actorId: req.user!.id,
      action: 'FEATURED_UPDATED',
      entityType: 'Game',
      details: { count: req.body.items.length },
      ipAddress: req.ip,
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Reports & Comments Moderation
router.get('/reports', async (_req, res, next) => {
  try {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        reporter: { select: { id: true, username: true, email: true } },
        resolvedBy: { select: { id: true, username: true } },
      },
    });
    res.json({ reports });
  } catch (err) {
    next(err);
  }
});

router.patch('/reports/:id', validate({ body: resolveReportSchema }), async (req, res, next) => {
  try {
    const report = await prisma.report.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        resolutionNote: req.body.resolutionNote ?? null,
        resolvedById: req.user!.id,
        resolvedAt:
          req.body.status === ReportStatus.RESOLVED || req.body.status === ReportStatus.DISMISSED
            ? new Date()
            : null,
      },
    });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'REPORT_UPDATED',
      entityType: 'Report',
      entityId: report.id,
      details: req.body,
      ipAddress: req.ip,
    });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.get('/comments', async (_req, res, next) => {
  try {
    const comments = await prisma.comment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, username: true, email: true } },
        game: { select: { id: true, title: true, slug: true } },
      },
    });
    res.json({ comments });
  } catch (err) {
    next(err);
  }
});

router.patch('/comments/:id', validate({ body: moderateCommentSchema }), async (req, res, next) => {
  try {
    const comment = await prisma.comment.update({
      where: { id: req.params.id },
      data: { status: req.body.status },
    });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'COMMENT_MODERATED',
      entityType: 'Comment',
      entityId: comment.id,
      details: req.body,
      ipAddress: req.ip,
    });
    res.json({ comment });
  } catch (err) {
    next(err);
  }
});

// Ad Slots
router.get('/ad-slots', async (_req, res, next) => {
  try {
    const slots = await prisma.adSlot.findMany({ orderBy: { name: 'asc' } });
    res.json({ slots });
  } catch (err) {
    next(err);
  }
});

router.post('/ad-slots', validate({ body: adSlotSchema }), async (req, res, next) => {
  try {
    const slot = await prisma.adSlot.create({ data: req.body });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'AD_SLOT_CREATED',
      entityType: 'AdSlot',
      entityId: slot.id,
      details: { name: slot.name },
      ipAddress: req.ip,
    });
    res.status(201).json({ slot });
  } catch (err) {
    next(err);
  }
});

router.patch('/ad-slots/:id', validate({ body: adSlotSchema.partial() }), async (req, res, next) => {
  try {
    const slot = await prisma.adSlot.update({
      where: { id: req.params.id },
      data: req.body,
    });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'AD_SLOT_UPDATED',
      entityType: 'AdSlot',
      entityId: slot.id,
      details: { name: slot.name, isEnabled: slot.isEnabled },
      ipAddress: req.ip,
    });
    res.json({ slot });
  } catch (err) {
    next(err);
  }
});

// Payout Queue
router.get('/payouts', async (_req, res, next) => {
  try {
    const payouts = await prisma.payout.findMany({
      orderBy: { requestedAt: 'desc' },
      include: {
        developerProfile: {
          select: {
            id: true,
            studioName: true,
            user: { select: { id: true, email: true, username: true } },
          },
        },
      },
    });
    res.json(serializeJson({ payouts }));
  } catch (err) {
    next(err);
  }
});

router.patch('/payouts/:id', validate({ body: processPayoutSchema }), async (req, res, next) => {
  try {
    const payout = await prisma.payout.findUnique({
      where: { id: req.params.id },
      include: { developerProfile: { select: { id: true, userId: true } } },
    });
    if (!payout) throw new NotFoundError('Payout not found.');

    if (payout.status === PayoutStatus.PAID) {
      throw new BadRequestError('This payout has already been marked as PAID.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextPayout = await tx.payout.update({
        where: { id: payout.id },
        data: {
          status: req.body.status,
          transactionRef: req.body.transactionRef ?? payout.transactionRef,
          rejectionReason: req.body.rejectionReason ?? null,
          processedAt: new Date(),
        },
      });

      if (req.body.status === PayoutStatus.PAID) {
        await tx.developerProfile.update({
          where: { id: payout.developerProfile.id },
          data: { totalPaidCents: { increment: BigInt(payout.amountCents) } },
        });
      }

      return nextPayout;
    });

    const notifType =
      req.body.status === PayoutStatus.PAID
        ? NotificationType.PAYOUT_PAID
        : req.body.status === PayoutStatus.APPROVED
          ? NotificationType.PAYOUT_APPROVED
          : NotificationType.PAYOUT_REJECTED;

    await Promise.all([
      createNotification({
        userId: payout.developerProfile.userId,
        type: notifType,
        title: `Payout ${req.body.status}`,
        message: `Your payout request of $${(payout.amountCents / 100).toFixed(2)} is now ${req.body.status}.${req.body.rejectionReason ? ` Reason: ${req.body.rejectionReason}` : ''}`,
        linkUrl: '/earnings',
      }),
      logAdminAction({
        actorId: req.user!.id,
        action: `PAYOUT_${req.body.status}`,
        entityType: 'Payout',
        entityId: payout.id,
        details: req.body,
        ipAddress: req.ip,
      }),
    ]);

    res.json(serializeJson({ payout: updated }));
  } catch (err) {
    next(err);
  }
});

// Platform Settings
router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings/:key', validate({ body: settingUpdateSchema }), async (req, res, next) => {
  try {
    const setting = await prisma.platformSetting.upsert({
      where: { key: req.params.key },
      update: {
        value: req.body.value as never,
        ...(req.body.description !== undefined ? { description: req.body.description } : {}),
      },
      create: {
        key: req.params.key,
        value: req.body.value as never,
        description: req.body.description ?? null,
      },
    });
    await logAdminAction({
      actorId: req.user!.id,
      action: 'SETTING_UPDATED',
      entityType: 'PlatformSetting',
      entityId: setting.key,
      details: req.body as never,
      ipAddress: req.ip,
    });
    res.json({ setting });
  } catch (err) {
    next(err);
  }
});

// Audit Log Viewer
router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: { actor: { select: { id: true, username: true, email: true } } },
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// Manual Roll-up Trigger (useful for testing or backfills)
router.post('/rollup', async (req, res, next) => {
  try {
    const dateStr = typeof req.body?.date === 'string' ? req.body.date : undefined;
    const target = dateStr ? new Date(dateStr) : undefined;
    const result = await rollupStatsForDate(target);
    await logAdminAction({
      actorId: req.user!.id,
      action: 'ROLLUP_TRIGGERED',
      entityType: 'DailyGameStats',
      details: result,
      ipAddress: req.ip,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
