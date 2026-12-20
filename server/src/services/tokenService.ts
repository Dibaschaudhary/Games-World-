import jwt, { type SignOptions } from 'jsonwebtoken';
import { AuthTokenType, type UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { generateOpaqueToken, sha256Hex } from '../utils/crypto';
import { UnauthorizedError } from '../utils/errors';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.GAMESWORLD_ACCESS_TOKEN_TTL as SignOptions['expiresIn'],
    issuer: 'gamesworld-api',
    audience: 'gamesworld-portals',
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      issuer: 'gamesworld-api',
      audience: 'gamesworld-portals',
    }) as AccessTokenPayload;
    if (!decoded || typeof decoded.sub !== 'string') {
      throw new UnauthorizedError('Invalid access token.');
    }
    return decoded;
  } catch {
    throw new UnauthorizedError('Access token expired or invalid.');
  }
}

export async function issueAuthToken(params: {
  userId: string;
  type: AuthTokenType;
  expiresInMs: number;
  userAgent?: string;
  ipAddress?: string;
}): Promise<string> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + params.expiresInMs);

  await prisma.authToken.create({
    data: {
      userId: params.userId,
      type: params.type,
      tokenHash,
      userAgent: params.userAgent?.slice(0, 255),
      ipAddress: params.ipAddress?.slice(0, 64),
      expiresAt,
    },
  });

  return rawToken;
}

export async function consumeAuthToken(rawToken: string, type: AuthTokenType) {
  const tokenHash = sha256Hex(rawToken);
  const record = await prisma.authToken.findUnique({ where: { tokenHash } });

  if (!record || record.type !== type) {
    throw new UnauthorizedError('Invalid or unknown token.');
  }
  if (record.revokedAt) {
    throw new UnauthorizedError('This token has already been used or revoked.');
  }
  if (record.expiresAt.getTime() < Date.now()) {
    throw new UnauthorizedError('This token has expired.');
  }

  await prisma.authToken.update({
    where: { id: record.id },
    data: { revokedAt: new Date() },
  });

  return record;
}

export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const tokenHash = sha256Hex(rawToken);
  await prisma.authToken.updateMany({
    where: { tokenHash, type: AuthTokenType.REFRESH_SESSION, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.authToken.updateMany({
    where: { userId, type: AuthTokenType.REFRESH_SESSION, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
