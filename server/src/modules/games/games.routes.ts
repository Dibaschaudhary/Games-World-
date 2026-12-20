import { Router } from 'express';
import { GameStatus, type Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { optionalAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { NotFoundError } from '../../utils/errors';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';
import { autocompleteQuerySchema, listGamesQuerySchema } from './games.schemas';

const router = Router();

const GAME_CARD_SELECT = {
  id: true,
  title: true,
  slug: true,
  shortDescription: true,
  thumbnailUrl: true,
  coverImageUrl: true,
  width: true,
  height: true,
  orientation: true,
  mobileSupported: true,
  multiplayer: true,
  isFeatured: true,
  playsCount: true,
  likesCount: true,
  dislikesCount: true,
  favoritesCount: true,
  avgRating: true,
  publishedAt: true,
  category: { select: { id: true, name: true, slug: true } },
  tags: { select: { tag: { select: { name: true, slug: true } } } },
} as const;

router.get('/home', async (_req, res, next) => {
  try {
    const baseWhere: Prisma.GameWhereInput = { status: GameStatus.APPROVED };
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [featured, newest, mostPlayed, categories, trendingStats] = await Promise.all([
      prisma.game.findMany({
        where: { ...baseWhere, isFeatured: true },
        orderBy: [{ featuredOrder: 'asc' }, { playsCount: 'desc' }],
        take: 8,
        select: GAME_CARD_SELECT,
      }),
      prisma.game.findMany({
        where: baseWhere,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 12,
        select: GAME_CARD_SELECT,
      }),
      prisma.game.findMany({
        where: baseWhere,
        orderBy: { playsCount: 'desc' },
        take: 12,
        select: GAME_CARD_SELECT,
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          games: {
            where: baseWhere,
            orderBy: { playsCount: 'desc' },
            take: 8,
            select: GAME_CARD_SELECT,
          },
        },
      }),
      prisma.dailyGameStats.groupBy({
        by: ['gameId'],
        where: { date: { gte: sevenDaysAgo } },
        _sum: { plays: true },
        orderBy: { _sum: { plays: 'desc' } },
        take: 12,
      }),
    ]);

    const trendingIds = trendingStats.map((s) => s.gameId);
    const trendingRaw =
      trendingIds.length > 0
        ? await prisma.game.findMany({
            where: { id: { in: trendingIds }, status: GameStatus.APPROVED },
            select: GAME_CARD_SELECT,
          })
        : [];
    const trendingById = new Map(trendingRaw.map((g) => [g.id, g]));
    const trending =
      trendingIds.length > 0
        ? trendingIds.map((id) => trendingById.get(id)).filter(Boolean)
        : mostPlayed.slice(0, 12);

    res.json({ featured, trending, newest, mostPlayed, categories });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { games: { where: { status: GameStatus.APPROVED } } } },
      },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/tags', async (_req, res, next) => {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { games: { where: { game: { status: GameStatus.APPROVED } } } } },
      },
    });
    res.json({ tags });
  } catch (err) {
    next(err);
  }
});

router.get('/autocomplete', validate({ query: autocompleteQuerySchema }), async (req, res, next) => {
  try {
    const q = String(req.query.q);
    const [games, categories, tags] = await Promise.all([
      prisma.game.findMany({
        where: {
          status: GameStatus.APPROVED,
          title: { contains: q, mode: 'insensitive' },
        },
        take: 6,
        orderBy: { playsCount: 'desc' },
        select: { id: true, title: true, slug: true, thumbnailUrl: true, category: { select: { name: true } } },
      }),
      prisma.category.findMany({
        where: { isActive: true, name: { contains: q, mode: 'insensitive' } },
        take: 3,
        select: { name: true, slug: true },
      }),
      prisma.tag.findMany({
        where: { name: { contains: q, mode: 'insensitive' } },
        take: 3,
        select: { name: true, slug: true },
      }),
    ]);

    res.json({ games, categories, tags });
  } catch (err) {
    next(err);
  }
});

router.get('/sitemap.xml', async (_req, res, next) => {
  try {
    const [games, categories, tags] = await Promise.all([
      prisma.game.findMany({
        where: { status: GameStatus.APPROVED },
        select: { slug: true, updatedAt: true },
      }),
      prisma.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      prisma.tag.findMany({ select: { slug: true } }),
    ]);

    const base = env.GAMESWORLD_PLAYER_URL.replace(/\/+$/, '');
    const urls: string[] = [
      `<url><loc>${base}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
      ...categories.map(
        (c) =>
          `<url><loc>${base}/category/${c.slug}</loc><lastmod>${c.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      ),
      ...tags.map(
        (t) =>
          `<url><loc>${base}/tag/${t.slug}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`,
      ),
      ...games.map(
        (g) =>
          `<url><loc>${base}/game/${g.slug}</loc><lastmod>${g.updatedAt.toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
      ),
    ];

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
    );
  } catch (err) {
    next(err);
  }
});

router.get('/', validate({ query: listGamesQuerySchema }), async (req, res, next) => {
  try {
    const { q, category, tag, mobile, multiplayer, sort } = req.query as unknown as {
      q?: string;
      category?: string;
      tag?: string;
      mobile?: 'true' | 'false';
      multiplayer?: 'true' | 'false';
      sort: 'popular' | 'newest' | 'rating' | 'trending';
      page: number;
      limit: number;
    };

    const { page, limit, skip } = parsePagination(req.query as { page?: number; limit?: number }, 24, 60);
    const where: Prisma.GameWhereInput = { status: GameStatus.APPROVED };

    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { shortDescription: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (category) where.category = { slug: category };
    if (tag) where.tags = { some: { tag: { slug: tag } } };
    if (mobile === 'true') where.mobileSupported = true;
    if (multiplayer === 'true') where.multiplayer = true;

    let orderBy: Prisma.GameOrderByWithRelationInput[] = [{ playsCount: 'desc' }];
    if (sort === 'newest') orderBy = [{ publishedAt: 'desc' }, { createdAt: 'desc' }];
    else if (sort === 'rating') orderBy = [{ avgRating: 'desc' }, { likesCount: 'desc' }];
    else if (sort === 'trending') orderBy = [{ favoritesCount: 'desc' }, { playsCount: 'desc' }];

    const [items, total] = await Promise.all([
      prisma.game.findMany({ where, orderBy, skip, take: limit, select: GAME_CARD_SELECT }),
      prisma.game.count({ where }),
    ]);

    res.json({ items, pagination: buildPaginationMeta(total, page, limit) });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const game = await prisma.game.findFirst({
      where: {
        slug: req.params.slug,
        status: GameStatus.APPROVED,
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        tags: { select: { tag: { select: { id: true, name: true, slug: true } } } },
        screenshots: { orderBy: { sortOrder: 'asc' }, select: { id: true, imageUrl: true, caption: true } },
        developer: {
          select: {
            id: true,
            username: true,
            developerProfile: { select: { studioName: true, studioSlug: true, isVerified: true } },
          },
        },
        activeVersion: { select: { id: true, versionNumber: true, entryUrl: true } },
      },
    });

    if (!game) {
      throw new NotFoundError('Game not found.');
    }

    const [related, userFavorite, userRating] = await Promise.all([
      prisma.game.findMany({
        where: {
          status: GameStatus.APPROVED,
          categoryId: game.categoryId,
          id: { not: game.id },
        },
        orderBy: { playsCount: 'desc' },
        take: 8,
        select: GAME_CARD_SELECT,
      }),
      req.user
        ? prisma.favorite.findUnique({ where: { gameId_userId: { gameId: game.id, userId: req.user.id } } })
        : null,
      req.user
        ? prisma.rating.findUnique({ where: { gameId_userId: { gameId: game.id, userId: req.user.id } } })
        : null,
    ]);

    // Never expose internal sdkTokenHash publicly
    const { sdkTokenHash: _hidden, ...publicGame } = game;

    res.json({
      game: {
        ...publicGame,
        isFavorited: Boolean(userFavorite),
        userVote: userRating?.vote ?? null,
        userStars: userRating?.stars ?? null,
      },
      related,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
