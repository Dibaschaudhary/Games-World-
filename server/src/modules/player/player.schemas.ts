import { z } from 'zod';
import { ReportTargetType, VoteType } from '@prisma/client';

export const ratingBodySchema = z.object({
  vote: z.nativeEnum(VoteType),
  stars: z.number().int().min(1).max(5).optional(),
});

export const commentBodySchema = z.object({
  content: z.string().trim().min(2).max(1500),
  parentId: z.string().min(1).optional(),
});

export const reportBodySchema = z.object({
  targetType: z.nativeEnum(ReportTargetType),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(1500).optional(),
});
