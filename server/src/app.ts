import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { corsMiddleware } from './config/cors';
import { logger } from './config/logger';
import { prisma } from './config/prisma';
import { csrfProtection } from './middleware/csrf';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { openApiSpec } from './docs/openapi';
import authRoutes from './modules/auth/auth.routes';
import gamesRoutes from './modules/games/games.routes';
import playerRoutes from './modules/player/player.routes';
import playsRoutes from './modules/plays/plays.routes';
import developerRoutes from './modules/developer/developer.routes';
import sdkRoutes from './modules/sdk/sdk.routes';
import adsRoutes from './modules/ads/ads.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import adminRoutes from './modules/admin/admin.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', env.cdnBaseUrl],
          frameSrc: [env.cdnBaseUrl],
          connectSrc: ["'self'", ...env.allowedOrigins, env.cdnBaseUrl],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(corsMiddleware);
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (!env.isTest) {
    app.use(pinoHttp({ logger }));
  }

  // Health check (verifies DB connectivity when available)
  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', service: 'gamesworld-server', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'degraded', service: 'gamesworld-server', database: 'unreachable' });
    }
  });

  // OpenAPI / Swagger docs
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api', apiLimiter);
  app.use(csrfProtection);

  app.use('/api/auth', authRoutes);
  app.use('/api/games', gamesRoutes);
  app.use('/api/player', playerRoutes);
  app.use('/api/plays', playsRoutes);
  app.use('/api/developer', developerRoutes);
  app.use('/api/sdk', sdkRoutes);
  app.use('/api/ads', adsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
