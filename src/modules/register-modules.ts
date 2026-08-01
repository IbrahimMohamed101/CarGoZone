import type { FastifyInstance } from 'fastify';

import { branchesModule } from './branches/branches.module.js';
import { contactsModule } from './contacts/contacts.module.js';
import { healthModule } from './health/health.module.js';
import { shipmentsModule } from './shipments/shipments.module.js';

export async function registerModules(app: FastifyInstance): Promise<void> {
  await app.register(healthModule, { prefix: '/health' });
  await app.register(branchesModule, { prefix: '/api/v1/branches' });
  await app.register(contactsModule, { prefix: '/api/v1/contacts' });
  await app.register(shipmentsModule, { prefix: '/api/v1/shipments' });
}
