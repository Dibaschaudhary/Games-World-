import { z } from 'zod';
import { AdSlotPlacement, RevenueEventType } from '@prisma/client';

export const slotsQuerySchema = z.object({
  placement: z.nativeEnum(AdSlotPlacement).optional(),
});

export const revenueEventSchema = z.object({
  gameId: z.string().min(1),
  adSlotId: z.string().min(1).optional(),
  eventType: z.nativeEnum(RevenueEventType),
  grossAmountCents: z.number().int().min(1).max(10_000_000),
  sessionId: z.string().trim().max(120).optional(),
});
