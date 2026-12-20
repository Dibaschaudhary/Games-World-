import type { Response, CookieOptions } from 'express';
import { env } from '../config/env';

export const ACCESS_COOKIE_NAME = 'gw_access';
export const REFRESH_COOKIE_NAME = 'gw_refresh';
export const CSRF_COOKIE_NAME = 'gw_csrf';

function baseCookieOptions(): CookieOptions {
  const options: CookieOptions = {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/',
  };
  if (env.GAMESWORLD_COOKIE_DOMAIN) {
    options.domain = env.GAMESWORLD_COOKIE_DOMAIN;
  }
  return options;
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  csrfToken: string,
): void {
  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...baseCookieOptions(),
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseCookieOptions(),
    maxAge: env.GAMESWORLD_REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });

  // Readable CSRF double-submit cookie so portals can echo it in X-CSRF-Token header.
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    ...baseCookieOptions(),
    httpOnly: false,
    maxAge: env.GAMESWORLD_REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  const opts = baseCookieOptions();
  res.clearCookie(ACCESS_COOKIE_NAME, opts);
  res.clearCookie(REFRESH_COOKIE_NAME, { ...opts, path: '/api/auth' });
  res.clearCookie(CSRF_COOKIE_NAME, { ...opts, httpOnly: false });
}
