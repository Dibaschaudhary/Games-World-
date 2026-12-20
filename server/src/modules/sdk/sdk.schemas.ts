import { z } from 'zod';

export const saveDataSchema = z.object({
  saveKey: z.string().trim().min(1).max(64).default('default'),
  data: z.record(z.unknown()),
});

export const submitScoreSchema = z.object({
  boardName: z.string().trim().min(1).max(64).default('default'),
  playerName: z.string().trim().min(1).max(40),
  score: z.number().int().min(0).max(2_000_000_000),
  metadata: z.record(z.unknown()).optional(),
});
