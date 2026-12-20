import { z } from 'zod';

export const listGamesQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(80).optional(),
  mobile: z.enum(['true', 'false']).optional(),
  multiplayer: z.enum(['true', 'false']).optional(),
  sort: z.enum(['popular', 'newest', 'rating', 'trending']).default('popular'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
});

export const autocompleteQuerySchema = z.object({
  q: z.string().trim().min(1).max(80),
});
