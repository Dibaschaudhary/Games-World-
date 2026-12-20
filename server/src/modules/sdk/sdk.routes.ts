import { Router, type NextFunction, type Request, type Response } from 'express';
import { prisma } from '../../config/prisma';
import { authenticate, optionalAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { sha256Hex } from '../../utils/crypto';
import { NotFoundError, UnauthorizedError } from '../../utils/errors';
import { saveDataSchema, submitScoreSchema } from './sdk.schemas';

const router = Router();

declare global {
  namespace Express {
    interface Request {
      sdkGame?: { id: string; slug: string; title: string };
    }
  }
}

async function verifyGameToken(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const rawToken = req.headers['x-game-token'];
    if (typeof rawToken !== 'string' || rawToken.length < 16) {
      throw new UnauthorizedError('Valid X-Game-Token header is required.');
    }

    const tokenHash = sha256Hex(rawToken);
    const game = await prisma.game.findUnique({
      where: { sdkTokenHash: tokenHash },
      select: { id: true, slug: true, title: true },
    });

    if (!game) {
      throw new UnauthorizedError('Invalid or revoked game SDK token.');
    }

    req.sdkGame = game;
    next();
  } catch (err) {
    next(err);
  }
}

router.use(verifyGameToken);

router.get('/saves/:saveKey', authenticate, async (req, res, next) => {
  try {
    const save = await prisma.gameSave.findUnique({
      where: {
        gameId_userId_saveKey: {
          gameId: req.sdkGame!.id,
          userId: req.user!.id,
          saveKey: req.params.saveKey,
        },
      },
    });
    if (!save) throw new NotFoundError('No save data found for that key.');
    res.json({ saveKey: save.saveKey, data: save.data, updatedAt: save.updatedAt });
  } catch (err) {
    next(err);
  }
});

router.put('/saves', authenticate, validate({ body: saveDataSchema }), async (req, res, next) => {
  try {
    const save = await prisma.gameSave.upsert({
      where: {
        gameId_userId_saveKey: {
          gameId: req.sdkGame!.id,
          userId: req.user!.id,
          saveKey: req.body.saveKey,
        },
      },
      update: { data: req.body.data },
      create: {
        gameId: req.sdkGame!.id,
        userId: req.user!.id,
        saveKey: req.body.saveKey,
        data: req.body.data,
      },
    });
    res.json({ saveKey: save.saveKey, data: save.data, updatedAt: save.updatedAt });
  } catch (err) {
    next(err);
  }
});

router.post('/leaderboard', optionalAuth, validate({ body: submitScoreSchema }), async (req, res, next) => {
  try {
    const entry = await prisma.leaderboardEntry.create({
      data: {
        gameId: req.sdkGame!.id,
        userId: req.user?.id ?? null,
        boardName: req.body.boardName,
        playerName: req.body.playerName,
        score: req.body.score,
        metadata: req.body.metadata ?? undefined,
      },
    });
    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
});

router.get('/leaderboard/:boardName', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const entries = await prisma.leaderboardEntry.findMany({
      where: {
        gameId: req.sdkGame!.id,
        boardName: req.params.boardName,
      },
      orderBy: [{ score: 'desc' }, { submittedAt: 'asc' }],
      take: limit,
      select: {
        id: true,
        playerName: true,
        score: true,
        metadata: true,
        submittedAt: true,
      },
    });
    res.json({ boardName: req.params.boardName, entries });
  } catch (err) {
    next(err);
  }
});

export default router;
