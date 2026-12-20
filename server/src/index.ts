import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/prisma';
import { startRollupScheduler, stopRollupScheduler } from './services/rollupService';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, docs: `${env.GAMESWORLD_API_URL}/api/docs` },
    'Games World API server is listening',
  );
  startRollupScheduler();
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down Games World API gracefully...');
  stopRollupScheduler();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
