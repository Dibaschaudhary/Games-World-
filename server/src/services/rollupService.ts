import cron from 'node-cron';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { logger } from '../config/logger';

function getUtcDayBounds(targetDate: Date): { dayStart: Date; dayEnd: Date; dateOnly: Date } {
  const y = targetDate.getUTCFullYear();
  const m = targetDate.getUTCMonth();
  const d = targetDate.getUTCDate();
  const dayStart = new Date(Date.UTC(y, m, d, 0, 0, 0, 0));
  const dayEnd = new Date(Date.UTC(y, m, d + 1, 0, 0, 0, 0));
  return { dayStart, dayEnd, dateOnly: dayStart };
}

/**
 * Aggregates Play and RevenueEvent rows for one UTC day into:
 * - DailyGameStats
 * - DailyDeveloperEarnings
 */
export async function rollupStatsForDate(targetDate?: Date): Promise<{
  date: string;
  gamesUpdated: number;
  developersUpdated: number;
}> {
  const base =
    targetDate ??
    new Date(Date.now() - 24 * 60 * 60 * 1000); // default: yesterday UTC
  const { dayStart, dayEnd, dateOnly } = getUtcDayBounds(base);

  const [plays, revenueEvents] = await Promise.all([
    prisma.play.findMany({
      where: { startedAt: { gte: dayStart, lt: dayEnd } },
      select: {
        gameId: true,
        userId: true,
        sessionId: true,
        durationSec: true,
      },
    }),
    prisma.revenueEvent.findMany({
      where: { occurredAt: { gte: dayStart, lt: dayEnd } },
      select: {
        gameId: true,
        developerProfileId: true,
        eventType: true,
        grossAmountCents: true,
        developerShareCents: true,
        platformShareCents: true,
      },
    }),
  ]);

  const gameBuckets = new Map<
    string,
    { plays: number; uniqueKeys: Set<string>; totalDurationSec: number; impressions: number; revenueCents: bigint }
  >();

  const ensureGame = (gameId: string) => {
    let b = gameBuckets.get(gameId);
    if (!b) {
      b = { plays: 0, uniqueKeys: new Set(), totalDurationSec: 0, impressions: 0, revenueCents: 0n };
      gameBuckets.set(gameId, b);
    }
    return b;
  };

  for (const p of plays) {
    const b = ensureGame(p.gameId);
    b.plays += 1;
    b.uniqueKeys.add(p.userId ?? `anon:${p.sessionId}`);
    b.totalDurationSec += Math.max(0, p.durationSec);
  }

  const devBuckets = new Map<
    string,
    { grossCents: bigint; developerShareCents: bigint; platformShareCents: bigint }
  >();

  for (const ev of revenueEvents) {
    const gb = ensureGame(ev.gameId);
    if (
      ev.eventType === 'AD_IMPRESSION' ||
      ev.eventType === 'PRE_ROLL_COMPLETE' ||
      ev.eventType === 'REWARDED_AD_COMPLETE'
    ) {
      gb.impressions += 1;
    }
    gb.revenueCents += BigInt(ev.grossAmountCents);

    let db = devBuckets.get(ev.developerProfileId);
    if (!db) {
      db = { grossCents: 0n, developerShareCents: 0n, platformShareCents: 0n };
      devBuckets.set(ev.developerProfileId, db);
    }
    db.grossCents += BigInt(ev.grossAmountCents);
    db.developerShareCents += BigInt(ev.developerShareCents);
    db.platformShareCents += BigInt(ev.platformShareCents);
  }

  for (const [gameId, b] of gameBuckets.entries()) {
    await prisma.dailyGameStats.upsert({
      where: { gameId_date: { gameId, date: dateOnly } },
      update: {
        plays: b.plays,
        uniquePlayers: b.uniqueKeys.size,
        totalDurationSec: b.totalDurationSec,
        impressions: b.impressions,
        revenueCents: b.revenueCents,
      },
      create: {
        gameId,
        date: dateOnly,
        plays: b.plays,
        uniquePlayers: b.uniqueKeys.size,
        totalDurationSec: b.totalDurationSec,
        impressions: b.impressions,
        revenueCents: b.revenueCents,
      },
    });
  }

  for (const [developerProfileId, b] of devBuckets.entries()) {
    await prisma.dailyDeveloperEarnings.upsert({
      where: { developerProfileId_date: { developerProfileId, date: dateOnly } },
      update: {
        grossCents: b.grossCents,
        developerShareCents: b.developerShareCents,
        platformShareCents: b.platformShareCents,
      },
      create: {
        developerProfileId,
        date: dateOnly,
        grossCents: b.grossCents,
        developerShareCents: b.developerShareCents,
        platformShareCents: b.platformShareCents,
      },
    });
  }

  return {
    date: dateOnly.toISOString().slice(0, 10),
    gamesUpdated: gameBuckets.size,
    developersUpdated: devBuckets.size,
  };
}

let scheduledTask: cron.ScheduledTask | null = null;

export function startRollupScheduler(): void {
  if (!env.ENABLE_CRON || env.isTest || scheduledTask) return;

  scheduledTask = cron.schedule(
    env.ROLLUP_CRON,
    async () => {
      try {
        const result = await rollupStatsForDate();
        logger.info(result, 'Nightly daily stats roll-up completed');
      } catch (err) {
        logger.error({ err }, 'Nightly daily stats roll-up failed');
      }
    },
    { timezone: 'UTC' },
  );

  logger.info({ cron: env.ROLLUP_CRON }, 'Scheduled nightly stats roll-up job');
}

export function stopRollupScheduler(): void {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
