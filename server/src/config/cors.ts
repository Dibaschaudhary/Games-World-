import cors from 'cors';
import { env } from './env';
import { ForbiddenError } from '../utils/errors';

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow non-browser clients (curl, server health checks, automated tests) with no Origin header.
    if (!origin) {
      callback(null, true);
      return;
    }

    const normalized = origin.replace(/\/+$/, '');
    if (env.allowedOrigins.includes(normalized)) {
      callback(null, true);
      return;
    }

    callback(new ForbiddenError(`Origin ${origin} is not allowed by Games World CORS policy.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With', 'X-Game-Token'],
  maxAge: 600,
});
