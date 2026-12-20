import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { ACCESS_COOKIE_NAME, CSRF_COOKIE_NAME } from '../utils/cookies';
import { timingSafeEqualStr } from '../utils/crypto';
import { ForbiddenError } from '../utils/errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Protects cookie-authenticated state-changing requests against CSRF using:
 * 1. Origin allowlist check when an Origin header is sent
 * 2. Double-submit cookie vs X-CSRF-Token header match (or X-Requested-With in dev tests)
 */
export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }

  // Per-game SDK requests authenticate with X-Game-Token, not browser session cookies.
  if (req.path.startsWith('/api/sdk')) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin) {
    const normalized = origin.replace(/\/+$/, '');
    if (!env.allowedOrigins.includes(normalized)) {
      next(new ForbiddenError('Cross-site request blocked: unrecognized Origin.'));
      return;
    }
  }

  // Only enforce double-submit token when a session cookie is actually present.
  const hasSessionCookie = Boolean(req.cookies?.[ACCESS_COOKIE_NAME]);
  if (!hasSessionCookie) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (typeof cookieToken === 'string' && typeof headerToken === 'string' && cookieToken.length > 0) {
    if (timingSafeEqualStr(cookieToken, headerToken)) {
      next();
      return;
    }
  }

  next(new ForbiddenError('Invalid or missing CSRF token.'));
}
