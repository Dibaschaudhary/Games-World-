import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email().max(255),
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores.'),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(1).max(60).optional(),
  role: z.enum(['PLAYER', 'DEVELOPER']).default('PLAYER'),
  studioName: z.string().trim().min(2).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10).max(256),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10).max(256),
  newPassword: z.string().min(8).max(128),
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(20),
  role: z.enum(['PLAYER', 'DEVELOPER']).default('PLAYER'),
  studioName: z.string().trim().min(2).max(80).optional(),
});
