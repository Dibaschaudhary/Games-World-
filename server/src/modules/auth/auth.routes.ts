import { Router } from 'express';
import argon2 from 'argon2';
import { OAuth2Client } from 'google-auth-library';
import { AuthProvider, AuthTokenType, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { authenticate } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from '../../utils/cookies';
import { generateOpaqueToken } from '../../utils/crypto';
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../utils/errors';
import { generateUniqueSlug } from '../../utils/slug';
import {
  consumeAuthToken,
  issueAuthToken,
  revokeAllUserSessions,
  revokeRefreshToken,
  signAccessToken,
} from '../../services/tokenService';
import { sendPasswordResetEmail, sendVerificationEmail } from '../../services/emailService';
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.schemas';

const router = Router();
const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  role: true,
  authProvider: true,
  emailVerified: true,
  country: true,
  createdAt: true,
  developerProfile: {
    select: {
      id: true,
      studioName: true,
      studioSlug: true,
      isVerified: true,
      revenueSharePercent: true,
    },
  },
} as const;

async function startSessionResponse(
  req: Parameters<Parameters<typeof router.post>[1]>[0],
  res: Parameters<Parameters<typeof router.post>[1]>[1],
  user: { id: string; email: string; role: UserRole },
) {
  const accessToken = signAccessToken({ sub: user.id, role: user.role, email: user.email });
  const refreshToken = await issueAuthToken({
    userId: user.id,
    type: AuthTokenType.REFRESH_SESSION,
    expiresInMs: env.GAMESWORLD_REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  });
  const csrfToken = generateOpaqueToken(24);
  setAuthCookies(res, accessToken, refreshToken, csrfToken);
  return { csrfToken };
}

router.post('/register', authLimiter, validate({ body: registerSchema }), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username: req.body.username }] },
      select: { email: true, username: true },
    });

    if (existing) {
      throw new ConflictError(
        existing.email === email
          ? 'An account with this email already exists.'
          : 'This username is already taken.',
      );
    }

    const passwordHash = await argon2.hash(req.body.password, { type: argon2.argon2id });
    const role = req.body.role === 'DEVELOPER' ? UserRole.DEVELOPER : UserRole.PLAYER;

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          username: req.body.username,
          displayName: req.body.displayName ?? req.body.username,
          passwordHash,
          role,
          authProvider: AuthProvider.EMAIL,
        },
        select: PUBLIC_USER_SELECT,
      });

      if (role === UserRole.DEVELOPER) {
        const studioName = req.body.studioName ?? `${req.body.username} Studio`;
        const studioSlug = await generateUniqueSlug(studioName, async (cand) => {
          const hit = await tx.developerProfile.findUnique({ where: { studioSlug: cand }, select: { id: true } });
          return Boolean(hit);
        });
        await tx.developerProfile.create({
          data: {
            userId: created.id,
            studioName,
            studioSlug,
            revenueSharePercent: env.DEFAULT_REVENUE_SHARE_PERCENT,
          },
        });
      }

      return created;
    });

    const verifyToken = await issueAuthToken({
      userId: user.id,
      type: AuthTokenType.EMAIL_VERIFY,
      expiresInMs: 24 * 60 * 60 * 1000,
      ipAddress: req.ip,
    });
    await sendVerificationEmail(user.email, user.username, verifyToken);

    const { csrfToken } = await startSessionResponse(req, res, {
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const freshUser = await prisma.user.findUnique({ where: { id: user.id }, select: PUBLIC_USER_SELECT });
    res.status(201).json({ user: freshUser, csrfToken });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        developerProfile: {
          select: {
            id: true,
            studioName: true,
            studioSlug: true,
            isVerified: true,
            revenueSharePercent: true,
          },
        },
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const valid = await argon2.verify(user.passwordHash, req.body.password);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    if (user.isBanned) {
      throw new ForbiddenError(
        user.banReason ? `Account suspended: ${user.banReason}` : 'Account suspended.',
      );
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const { csrfToken } = await startSessionResponse(req, res, user);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        authProvider: user.authProvider,
        emailVerified: user.emailVerified,
        country: user.country,
        createdAt: user.createdAt,
        developerProfile: user.developerProfile,
      },
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/google', authLimiter, validate({ body: googleLoginSchema }), async (req, res, next) => {
  try {
    if (!googleClient || !env.GOOGLE_CLIENT_ID) {
      throw new ForbiddenError('Google sign-in is not configured on this server.');
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.sub) {
      throw new UnauthorizedError('Invalid Google identity token.');
    }

    const email = payload.email.toLowerCase();
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId: payload.sub }, { email }] },
      select: { ...PUBLIC_USER_SELECT, isBanned: true, banReason: true, googleId: true },
    });

    if (user?.isBanned) {
      throw new ForbiddenError(user.banReason ? `Account suspended: ${user.banReason}` : 'Account suspended.');
    }

    if (!user) {
      const baseUsername = (payload.email.split('@')[0] || 'player').replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 24);
      const uniqueUsername = await generateUniqueSlug(baseUsername, async (cand) => {
        const hit = await prisma.user.findUnique({ where: { username: cand }, select: { id: true } });
        return Boolean(hit);
      });

      const role = req.body.role === 'DEVELOPER' ? UserRole.DEVELOPER : UserRole.PLAYER;
      user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email,
            username: uniqueUsername,
            displayName: payload.name ?? uniqueUsername,
            avatarUrl: payload.picture ?? null,
            role,
            authProvider: AuthProvider.GOOGLE,
            googleId: payload.sub,
            emailVerified: Boolean(payload.email_verified),
            emailVerifiedAt: payload.email_verified ? new Date() : null,
          },
          select: { ...PUBLIC_USER_SELECT, isBanned: true, banReason: true, googleId: true },
        });

        if (role === UserRole.DEVELOPER) {
          const studioName = req.body.studioName ?? `${payload.name ?? uniqueUsername} Studio`;
          const studioSlug = await generateUniqueSlug(studioName, async (cand) => {
            const hit = await tx.developerProfile.findUnique({ where: { studioSlug: cand }, select: { id: true } });
            return Boolean(hit);
          });
          await tx.developerProfile.create({
            data: {
              userId: created.id,
              studioName,
              studioSlug,
              revenueSharePercent: env.DEFAULT_REVENUE_SHARE_PERCENT,
            },
          });
        }
        return created;
      });
    } else if (!user.googleId) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: payload.sub,
          emailVerified: user.emailVerified || Boolean(payload.email_verified),
          lastLoginAt: new Date(),
        },
      });
    }

    const { csrfToken } = await startSessionResponse(req, res, {
      id: user.id,
      email: user.email,
      role: user.role,
    });
    const freshUser = await prisma.user.findUnique({ where: { id: user.id }, select: PUBLIC_USER_SELECT });
    res.json({ user: freshUser, csrfToken });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', authLimiter, async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof rawRefresh !== 'string' || !rawRefresh) {
      throw new UnauthorizedError('Missing refresh session cookie.');
    }

    const tokenRecord = await consumeAuthToken(rawRefresh, AuthTokenType.REFRESH_SESSION);
    const user = await prisma.user.findUnique({
      where: { id: tokenRecord.userId },
      select: { ...PUBLIC_USER_SELECT, isBanned: true, banReason: true },
    });

    if (!user || user.isBanned) {
      clearAuthCookies(res);
      throw new ForbiddenError('Session is no longer valid.');
    }

    const { csrfToken } = await startSessionResponse(req, res, user);
    res.json({ user, csrfToken });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof rawRefresh === 'string' && rawRefresh) {
      await revokeRefreshToken(rawRefresh);
    }
    clearAuthCookies(res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: PUBLIC_USER_SELECT,
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-email', validate({ body: verifyEmailSchema }), async (req, res, next) => {
  try {
    const tokenRecord = await consumeAuthToken(req.body.token, AuthTokenType.EMAIL_VERIFY);
    await prisma.user.update({
      where: { id: tokenRecord.userId },
      data: { emailVerified: true, emailVerifiedAt: new Date() },
    });
    res.json({ ok: true, message: 'Email verified successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-verification', authLimiter, authenticate, async (req, res, next) => {
  try {
    if (req.user!.emailVerified) {
      res.json({ ok: true, message: 'Email is already verified.' });
      return;
    }
    const token = await issueAuthToken({
      userId: req.user!.id,
      type: AuthTokenType.EMAIL_VERIFY,
      expiresInMs: 24 * 60 * 60 * 1000,
      ipAddress: req.ip,
    });
    await sendVerificationEmail(req.user!.email, req.user!.username, token);
    res.json({ ok: true, message: 'Verification email sent.' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', authLimiter, validate({ body: forgotPasswordSchema }), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } });
    // Always return success message to prevent email enumeration.
    if (user) {
      const token = await issueAuthToken({
        userId: user.id,
        type: AuthTokenType.PASSWORD_RESET,
        expiresInMs: 60 * 60 * 1000,
        ipAddress: req.ip,
      });
      await sendPasswordResetEmail(user.email, token);
    }
    res.json({ ok: true, message: 'If an account matches that email, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), async (req, res, next) => {
  try {
    const tokenRecord = await consumeAuthToken(req.body.token, AuthTokenType.PASSWORD_RESET);
    const passwordHash = await argon2.hash(req.body.newPassword, { type: argon2.argon2id });
    await prisma.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash },
    });
    await revokeAllUserSessions(tokenRecord.userId);
    clearAuthCookies(res);
    res.json({ ok: true, message: 'Password updated. Please sign in with your new password.' });
  } catch (err) {
    next(err);
  }
});

export default router;
