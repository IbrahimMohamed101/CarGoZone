import type { FastifyInstance } from 'fastify';

import { buildApp } from './app.js';
import { env } from './config/env.js';

async function start(): Promise<void> {
  let app: FastifyInstance | undefined;

  try {
    app = await buildApp();

    const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
      app?.log.info({ signal }, 'shutdown signal received');
      await app?.close();
    };

    process.once('SIGINT', () => {
      void shutdown('SIGINT');
    });
    process.once('SIGTERM', () => {
      void shutdown('SIGTERM');
    });

    await app.listen({ host: env.HOST, port: env.PORT });
  } catch (error) {
    if (app) {
      app.log.error({ err: error }, 'server startup failed');
      await app.close();
    } else {
      console.error('Server startup failed', error);
    }
    process.exitCode = 1;
  }
}

void start();
