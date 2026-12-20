import { z } from 'zod';
import { AdSlotPlacement, CommentStatus, PayoutStatus, ReportStatus } from '@prisma/client';

export const reviewGameSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT', 'UNPUBLISH']),
  reason: z.string().trim().max(1000).optional(),
});

export const banUserSchema = z.object({
  isBanned: z.boolean(),
  reason: z.string().trim().max(500).optional(),
});

export const verifyDeveloperSchema = z.object({
  isVerified: z.boolean(),
  revenueSharePercent: z.number().int().min(10).max(95).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(50),
  slug: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(500).optional(),
  iconName: z.string().trim().max(50).optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const featuredOrderSchema = z.object({
  items: z.array(
    z.object({
      gameId: z.string().min(1),
      isFeatured: z.boolean(),
      featuredOrder: z.number().int().min(0),
    }),
  ),
});

export const resolveReportSchema = z.object({
  status: z.nativeEnum(ReportStatus),
  resolutionNote: z.string().trim().max(1000).optional(),
});

export const moderateCommentSchema = z.object({
  status: z.nativeEnum(CommentStatus),
});

export const adSlotSchema = z.object({
  name: z.string().trim().min(2).max(80),
  placement: z.nativeEnum(AdSlotPlacement),
  provider: z.string().trim().min(2).max(60),
  adUnitCode: z.string().max(4000),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  isEnabled: z.boolean().default(true),
  cpmCents: z.number().int().min(0).default(0),
});

export const processPayoutSchema = z.object({
  status: z.enum([PayoutStatus.APPROVED, PayoutStatus.PAID, PayoutStatus.REJECTED]),
  transactionRef: z.string().trim().max(120).optional(),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const settingUpdateSchema = z.object({
  value: z.unknown(),
  description: z.string().trim().max(300).optional(),
});
