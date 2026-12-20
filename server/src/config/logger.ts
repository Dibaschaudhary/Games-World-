import pino from 'pino';
import { env } from './env';

export const logger = pino({
  level: env.isTest ? 'silent' : env.isProd ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.payoutDetails',
      '*.token',
      '*.refreshToken',
      '*.sdkToken',
    ],
    censor: '[REDACTED]',
  },
  base: {
    service: 'gamesworld-server',
    env: env.NODE_ENV,
  },
});
