import type { FastifyInstance } from 'fastify';

import { databasePlugin } from './database.plugin.js';
import { errorHandlerPlugin } from './error-handler.plugin.js';
import { requestContextPlugin } from './request-context.plugin.js';
import { swaggerPlugin } from './swagger.plugin.js';

export async function registerCorePlugins(app: FastifyInstance): Promise<void> {
  await app.register(requestContextPlugin);
  await app.register(databasePlugin);
  await app.register(errorHandlerPlugin);
  await app.register(swaggerPlugin);
}
