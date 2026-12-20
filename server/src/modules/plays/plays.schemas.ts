import { z } from 'zod';

export const startPlaySchema = z.object({
  gameId: z.string().min(1),
  sessionId: z.string().trim().min(6).max(120),
  deviceType: z.enum(['desktop', 'mobile', 'tablet']).optional(),
  referrer: z.string().trim().max(300).optional(),
});

export const endPlaySchema = z.object({
  durationSec: z.number().int().min(0).max(86400),
});
