import { Router } from 'express';
import { GameStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { optionalAuth } from '../../middleware/auth';
import { playLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { NotFoundError } from '../../utils/errors';
import { endPlaySchema, startPlaySchema } from './plays.schemas';

const router = Router();

function extractCountry(headers: Record<string, unknown>): string | null {
  const candidates = [headers['cf-ipcountry'], headers['x-vercel-ip-country'], headers['x-country-code']];
  for (const val of candidates) {
    if (typeof val === 'string' && /^[A-Za-z]{2}$/.test(val.trim())) {
      return val.trim().toUpperCase();
    }
  }
  return null;
}

router.post('/start', playLimiter, optionalAuth, validate({ body: startPlaySchema }), async (req, res, next) => {
  try {
    const game = await prisma.game.findFirst({
      where: { id: req.body.gameId, status: GameStatus.APPROVED },
      select: { id: true },
    });
    if (!game) throw new NotFoundError('Game not found.');

    const country = extractCountry(req.headers as Record<string, unknown>);
    const [play] = await prisma.$transaction([
      prisma.play.create({
        data: {
          gameId: game.id,
          userId: req.user?.id ?? null,
          sessionId: req.body.sessionId,
          country,
          deviceType: req.body.deviceType ?? null,
          referrer: req.body.referrer ?? null,
        },
      }),
      prisma.game.update({
        where: { id: game.id },
        data: { playsCount: { increment: 1 } },
      }),
    ]);

    res.status(201).json({ playId: play.id, startedAt: play.startedAt });
  } catch (err) {
    next(err);
  }
});

router.post('/:playId/end', playLimiter, validate({ body: endPlaySchema }), async (req, res, next) => {
  try {
    const play = await prisma.play.findUnique({ where: { id: req.params.playId } });
    if (!play) throw new NotFoundError('Play session not found.');

    const durationSec = Math.max(play.durationSec, req.body.durationSec);
    const updated = await prisma.play.update({
      where: { id: play.id },
      data: {
        durationSec,
        endedAt: new Date(),
      },
    });

    const avgAgg = await prisma.play.aggregate({
      where: { gameId: play.gameId, durationSec: { gt: 0 } },
      _avg: { durationSec: true },
    });

    await prisma.game.update({
      where: { id: play.gameId },
      data: { avgDurationSec: Math.round(avgAgg._avg.durationSec ?? 0) },
    });

    res.json({ play: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
