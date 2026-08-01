import Fastify, { type FastifyInstance } from 'fastify';

import { env } from './config/env.js';
import { registerModules } from './modules/register-modules.js';
import { registerCorePlugins } from './plugins/register-core-plugins.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.LOG_LEVEL,
          },
    requestIdHeader: 'x-request-id',
  });

  await registerCorePlugins(app);
  await registerModules(app);

  await app.ready();
  return app;
}
