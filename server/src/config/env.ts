import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const boolFromEnv = z
  .string()
  .optional()
  .transform((val) => val === 'true' || val === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://gamesworld:gamesworld_dev@localhost:5432/gamesworld?schema=public'),

  GAMESWORLD_PLAYER_URL: z.string().url().default('http://localhost:3001'),
  GAMESWORLD_DEV_URL: z.string().url().default('http://localhost:3002'),
  GAMESWORLD_ADMIN_URL: z.string().url().default('http://localhost:3003'),
  GAMESWORLD_API_URL: z.string().url().default('http://localhost:4000'),
  GAMESWORLD_CDN_URL: z.string().url().default('http://localhost:9000/gamesworld-games'),
  GAMESWORLD_COOKIE_DOMAIN: z.string().optional().default(''),

  GAMESWORLD_JWT_SECRET: z.string().min(32).optional(),
  GAMESWORLD_JWT_REFRESH_SECRET: z.string().min(32).optional(),
  GAMESWORLD_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'GAMESWORLD_ENCRYPTION_KEY must be 64 hex characters (32 bytes)')
    .optional(),

  GAMESWORLD_ACCESS_TOKEN_TTL: z.string().default('15m'),
  GAMESWORLD_REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(30),

  GOOGLE_CLIENT_ID: z.string().optional().default(''),

  S3_ENDPOINT: z.string().optional().default('http://localhost:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().default('gamesworld-games'),
  S3_ACCESS_KEY_ID: z.string().optional().default(''),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(''),
  S3_FORCE_PATH_STYLE: boolFromEnv.default('true'),

  SMTP_HOST: z.string().default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: boolFromEnv.default('false'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('Games World <noreply@gamesworld.local>'),

  MAX_ZIP_UPLOAD_BYTES: z.coerce.number().int().positive().default(50 * 1024 * 1024),
  MAX_UNCOMPRESSED_BYTES: z.coerce.number().int().positive().default(150 * 1024 * 1024),
  MAX_ZIP_FILE_COUNT: z.coerce.number().int().positive().default(500),

  DEFAULT_REVENUE_SHARE_PERCENT: z.coerce.number().int().min(1).max(95).default(70),
  MIN_PAYOUT_CENTS: z.coerce.number().int().min(100).default(5000),

  ROLLUP_CRON: z.string().default('15 1 * * *'),
  ENABLE_CRON: z
    .string()
    .optional()
    .transform((v) => v !== 'false' && v !== '0'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid server environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

if (raw.NODE_ENV === 'production') {
  const missingProd: string[] = [];
  if (!raw.GAMESWORLD_JWT_SECRET) missingProd.push('GAMESWORLD_JWT_SECRET');
  if (!raw.GAMESWORLD_JWT_REFRESH_SECRET) missingProd.push('GAMESWORLD_JWT_REFRESH_SECRET');
  if (!raw.GAMESWORLD_ENCRYPTION_KEY) missingProd.push('GAMESWORLD_ENCRYPTION_KEY');
  if (missingProd.length > 0) {
    console.error(`Missing required production secrets: ${missingProd.join(', ')}`);
    process.exit(1);
  }
}

// Ephemeral in-memory fallback keys keep dev/test bootable without hardcoded secret literals.
const ephemeralJwt = crypto.randomBytes(32).toString('hex');
const ephemeralRefresh = crypto.randomBytes(32).toString('hex');
const ephemeralEncryption = crypto.randomBytes(32).toString('hex');

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  jwtSecret: raw.GAMESWORLD_JWT_SECRET ?? ephemeralJwt,
  jwtRefreshSecret: raw.GAMESWORLD_JWT_REFRESH_SECRET ?? ephemeralRefresh,
  encryptionKeyHex: raw.GAMESWORLD_ENCRYPTION_KEY ?? ephemeralEncryption,
  allowedOrigins: Array.from(
    new Set([
      raw.GAMESWORLD_PLAYER_URL.replace(/\/+$/, ''),
      raw.GAMESWORLD_DEV_URL.replace(/\/+$/, ''),
      raw.GAMESWORLD_ADMIN_URL.replace(/\/+$/, ''),
    ]),
  ),
  cdnBaseUrl: raw.GAMESWORLD_CDN_URL.replace(/\/+$/, ''),
};
