import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ACCESS_COOKIE_NAME } from '../utils/cookies';
import { verifyAccessToken } from '../services/tokenService';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  role: UserRole;
  emailVerified: boolean;
  isBanned: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function extractAccessToken(req: Request): string | null {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      throw new UnauthorizedError('Sign in required.');
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        emailVerified: true,
        isBanned: true,
        banReason: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('Account not found.');
    }
    if (user.isBanned) {
      throw new ForbiddenError(
        user.banReason ? `Account suspended: ${user.banReason}` : 'Account suspended.',
      );
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractAccessToken(req);
    if (!token) {
      next();
      return;
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        emailVerified: true,
        isBanned: true,
      },
    });

    if (user && !user.isBanned) {
      req.user = user;
    }
  } catch {
    // Treat invalid optional tokens as guest traffic.
  }
  next();
}
