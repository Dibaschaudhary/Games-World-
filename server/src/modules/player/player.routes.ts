import { Router } from 'express';
import { CommentStatus, GameStatus, NotificationType } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { authenticate, optionalAuth } from '../../middleware/auth';
import { reportLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { ForbiddenError, NotFoundError } from '../../utils/errors';
import { createNotification } from '../../services/notificationService';
import { assertReportTargetExists } from '../../services/targetVerifier';
import { commentBodySchema, ratingBodySchema, reportBodySchema } from './player.schemas';

const router = Router();

// Favorites
router.get('/favorites', authenticate, async (req, res, next) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.id, game: { status: GameStatus.APPROVED } },
      orderBy: { createdAt: 'desc' },
      include: {
        game: {
          select: {
            id: true,
            title: true,
            slug: true,
            thumbnailUrl: true,
            playsCount: true,
            avgRating: true,
            category: { select: { name: true, slug: true } },
          },
        },
      },
    });
    res.json({ items: favorites.map((f) => f.game) });
  } catch (err) {
    next(err);
  }
});

router.post('/favorites/:gameId', authenticate, async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const game = await prisma.game.findFirst({ where: { id: gameId, status: GameStatus.APPROVED }, select: { id: true } });
    if (!game) throw new NotFoundError('Game not found.');

    const existing = await prisma.favorite.findUnique({
      where: { gameId_userId: { gameId, userId: req.user!.id } },
    });

    if (!existing) {
      await prisma.$transaction([
        prisma.favorite.create({ data: { gameId, userId: req.user!.id } }),
        prisma.game.update({ where: { id: gameId }, data: { favoritesCount: { increment: 1 } } }),
      ]);
    }

    res.json({ favorited: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/favorites/:gameId', authenticate, async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const deleted = await prisma.favorite.deleteMany({
      where: { gameId, userId: req.user!.id },
    });
    if (deleted.count > 0) {
      await prisma.game.update({
        where: { id: gameId },
        data: { favoritesCount: { decrement: 1 } },
      });
    }
    res.json({ favorited: false });
  } catch (err) {
    next(err);
  }
});

// Play history / Continue playing
router.get('/history', authenticate, async (req, res, next) => {
  try {
    const recentPlays = await prisma.play.findMany({
      where: { userId: req.user!.id, game: { status: GameStatus.APPROVED } },
      orderBy: { startedAt: 'desc' },
      take: 40,
      include: {
        game: {
          select: {
            id: true,
            title: true,
            slug: true,
            thumbnailUrl: true,
            playsCount: true,
            avgRating: true,
            category: { select: { name: true, slug: true } },
          },
        },
      },
    });

    const seen = new Set<string>();
    const items = [];
    for (const p of recentPlays) {
      if (seen.has(p.gameId)) continue;
      seen.add(p.gameId);
      items.push({ ...p.game, lastPlayedAt: p.startedAt, lastDurationSec: p.durationSec });
      if (items.length >= 20) break;
    }

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Ratings (like / dislike + optional 1-5 stars)
router.post('/games/:gameId/rating', authenticate, validate({ body: ratingBodySchema }), async (req, res, next) => {
  try {
    const { gameId } = req.params;
    const game = await prisma.game.findFirst({ where: { id: gameId, status: GameStatus.APPROVED }, select: { id: true } });
    if (!game) throw new NotFoundError('Game not found.');

    await prisma.rating.upsert({
      where: { gameId_userId: { gameId, userId: req.user!.id } },
      update: { vote: req.body.vote, stars: req.body.stars ?? null },
      create: { gameId, userId: req.user!.id, vote: req.body.vote, stars: req.body.stars ?? null },
    });

    const [likesCount, dislikesCount, starAgg] = await Promise.all([
      prisma.rating.count({ where: { gameId, vote: 'LIKE' } }),
      prisma.rating.count({ where: { gameId, vote: 'DISLIKE' } }),
      prisma.rating.aggregate({ where: { gameId, stars: { not: null } }, _avg: { stars: true } }),
    ]);

    const totalVotes = likesCount + dislikesCount;
    const derivedAvg =
      starAgg._avg.stars !== null
        ? Number(starAgg._avg.stars.toFixed(2))
        : totalVotes > 0
          ? Number(((likesCount / totalVotes) * 5).toFixed(2))
          : 0;

    await prisma.game.update({
      where: { id: gameId },
      data: { likesCount, dislikesCount, avgRating: derivedAvg },
    });

    res.json({ likesCount, dislikesCount, avgRating: derivedAvg, userVote: req.body.vote });
  } catch (err) {
    next(err);
  }
});

// Comments & replies
router.get('/games/:gameId/comments', optionalAuth, async (req, res, next) => {
  try {
    const comments = await prisma.comment.findMany({
      where: {
        gameId: req.params.gameId,
        parentId: null,
        status: CommentStatus.VISIBLE,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        replies: {
          where: { status: CommentStatus.VISIBLE },
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
      },
    });
    res.json({ comments });
  } catch (err) {
    next(err);
  }
});

router.post('/games/:gameId/comments', authenticate, validate({ body: commentBodySchema }), async (req, res, next) => {
  try {
    const game = await prisma.game.findFirst({
      where: { id: req.params.gameId, status: GameStatus.APPROVED },
      select: { id: true, title: true, slug: true, developerId: true },
    });
    if (!game) throw new NotFoundError('Game not found.');

    if (req.body.parentId) {
      const parent = await prisma.comment.findFirst({
        where: { id: req.body.parentId, gameId: game.id, status: CommentStatus.VISIBLE },
        select: { id: true },
      });
      if (!parent) throw new NotFoundError('Parent comment not found.');
    }

    const comment = await prisma.comment.create({
      data: {
        gameId: game.id,
        userId: req.user!.id,
        parentId: req.body.parentId ?? null,
        content: req.body.content,
      },
      include: {
        user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    if (game.developerId !== req.user!.id) {
      await createNotification({
        userId: game.developerId,
        type: NotificationType.NEW_COMMENT,
        title: `New comment on ${game.title}`,
        message: `${req.user!.username}: ${req.body.content.slice(0, 120)}`,
        linkUrl: `/games/${game.id}`,
      });
    }

    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
});

router.delete('/comments/:commentId', authenticate, async (req, res, next) => {
  try {
    const comment = await prisma.comment.findUnique({ where: { id: req.params.commentId } });
    if (!comment) throw new NotFoundError('Comment not found.');
    if (comment.userId !== req.user!.id && req.user!.role !== 'ADMIN') {
      throw new ForbiddenError('You can only delete your own comments.');
    }
    await prisma.comment.update({
      where: { id: comment.id },
      data: { status: CommentStatus.DELETED },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Reports (verifies target exists since targetId has no DB foreign key)
router.post('/reports', reportLimiter, optionalAuth, validate({ body: reportBodySchema }), async (req, res, next) => {
  try {
    await assertReportTargetExists(req.body.targetType, req.body.targetId);

    const report = await prisma.report.create({
      data: {
        reporterId: req.user?.id ?? null,
        targetType: req.body.targetType,
        targetId: req.body.targetId,
        reason: req.body.reason,
        details: req.body.details ?? null,
      },
    });

    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
});

export default router;
