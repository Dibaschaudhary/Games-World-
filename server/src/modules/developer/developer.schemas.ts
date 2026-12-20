import { z } from 'zod';
import { GameOrientation } from '@prisma/client';

export const updateProfileSchema = z.object({
  studioName: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(1000).optional(),
  websiteUrl: z.string().url().optional().or(z.literal('')),
  supportEmail: z.string().email().optional().or(z.literal('')),
  twitterUrl: z.string().url().optional().or(z.literal('')),
  discordUrl: z.string().url().optional().or(z.literal('')),
  payoutMethod: z.enum(['paypal', 'wise', 'bank_transfer']).optional(),
  payoutDetails: z
    .object({
      accountHolder: z.string().trim().min(2).max(120),
      accountIdentifier: z.string().trim().min(3).max(200),
      bankName: z.string().trim().max(120).optional(),
      swiftCode: z.string().trim().max(32).optional(),
    })
    .optional(),
});

export const createGameSchema = z.object({
  title: z.string().trim().min(2).max(100),
  categoryId: z.string().min(1),
  shortDescription: z.string().trim().max(200).optional(),
  description: z.string().trim().min(10).max(5000),
  controlsText: z.string().trim().max(1000).optional(),
  version: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+$/, 'Version must follow semantic format like 1.0.0')
    .default('1.0.0'),
  width: z.coerce.number().int().min(240).max(3840).default(1280),
  height: z.coerce.number().int().min(240).max(2160).default(720),
  orientation: z.nativeEnum(GameOrientation).default(GameOrientation.LANDSCAPE),
  mobileSupported: z.coerce.boolean().default(false),
  multiplayer: z.coerce.boolean().default(false),
  tagSlugs: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  changelog: z.string().trim().max(1000).optional(),
});

export const updateGameSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  categoryId: z.string().min(1).optional(),
  shortDescription: z.string().trim().max(200).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  controlsText: z.string().trim().max(1000).optional(),
  width: z.coerce.number().int().min(240).max(3840).optional(),
  height: z.coerce.number().int().min(240).max(2160).optional(),
  orientation: z.nativeEnum(GameOrientation).optional(),
  mobileSupported: z.coerce.boolean().optional(),
  multiplayer: z.coerce.boolean().optional(),
  tagSlugs: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
});

export const uploadVersionSchema = z.object({
  versionNumber: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+$/, 'Version must follow semantic format like 1.1.0'),
  changelog: z.string().trim().max(1000).optional(),
});

export const rollbackSchema = z.object({
  versionId: z.string().min(1),
});

export const requestPayoutSchema = z.object({
  amountCents: z.number().int().positive(),
});
