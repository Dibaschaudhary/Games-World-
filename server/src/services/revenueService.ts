import type { RevenueEventType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { NotFoundError } from '../utils/errors';

export function calculateRevenueSplit(grossAmountCents: number, sharePercent: number): {
  developerShareCents: number;
  platformShareCents: number;
  sharePercentApplied: number;
} {
  const clampedPercent = Math.max(0, Math.min(100, Math.trunc(sharePercent)));
  const gross = Math.max(0, Math.trunc(grossAmountCents));
  const developerShareCents = Math.floor((gross * clampedPercent) / 100);
  const platformShareCents = gross - developerShareCents;
  return {
    developerShareCents,
    platformShareCents,
    sharePercentApplied: clampedPercent,
  };
}

export async function recordRevenueEvent(params: {
  gameId: string;
  adSlotId?: string | null;
  eventType: RevenueEventType;
  grossAmountCents: number;
  currency?: string;
  country?: string | null;
  sessionId?: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: params.gameId },
      select: {
        id: true,
        developer: {
          select: {
            developerProfile: {
              select: { id: true, revenueSharePercent: true },
            },
          },
        },
      },
    });

    if (!game) throw new NotFoundError('Game not found.');
    const devProfile = game.developer.developerProfile;
    if (!devProfile) {
      throw new NotFoundError('Developer profile not found for this game.');
    }

    const split = calculateRevenueSplit(params.grossAmountCents, devProfile.revenueSharePercent);

    const event = await tx.revenueEvent.create({
      data: {
        gameId: game.id,
        developerProfileId: devProfile.id,
        adSlotId: params.adSlotId ?? null,
        eventType: params.eventType,
        grossAmountCents: params.grossAmountCents,
        developerShareCents: split.developerShareCents,
        platformShareCents: split.platformShareCents,
        sharePercentApplied: split.sharePercentApplied,
        currency: params.currency ?? 'USD',
        country: params.country?.slice(0, 2).toUpperCase() ?? null,
        sessionId: params.sessionId ?? null,
      },
    });

    await tx.developerProfile.update({
      where: { id: devProfile.id },
      data: {
        totalEarningsCents: { increment: BigInt(split.developerShareCents) },
      },
    });

    return event;
  });
}

export async function getDeveloperAvailableBalanceCents(developerProfileId: string): Promise<{
  totalEarningsCents: bigint;
  totalPaidCents: bigint;
  pendingPayoutsCents: bigint;
  availableBalanceCents: bigint;
}> {
  const [profile, pendingAgg] = await Promise.all([
    prisma.developerProfile.findUnique({
      where: { id: developerProfileId },
      select: { totalEarningsCents: true, totalPaidCents: true },
    }),
    prisma.payout.aggregate({
      where: {
        developerProfileId,
        status: { in: ['PENDING', 'APPROVED'] },
      },
      _sum: { amountCents: true },
    }),
  ]);

  if (!profile) throw new NotFoundError('Developer profile not found.');

  const totalEarningsCents = BigInt(profile.totalEarningsCents);
  const totalPaidCents = BigInt(profile.totalPaidCents);
  const pendingPayoutsCents = BigInt(pendingAgg._sum.amountCents ?? 0);
  const available = totalEarningsCents - totalPaidCents - pendingPayoutsCents;

  return {
    totalEarningsCents,
    totalPaidCents,
    pendingPayoutsCents,
    availableBalanceCents: available > 0n ? available : 0n,
  };
}
