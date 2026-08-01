import fp from 'fastify-plugin';
import { Pool } from 'pg';

import { env } from '../config/env.js';

export const databasePlugin = fp(
  async (app) => {
    const pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: env.DB_POOL_MAX,
      application_name: 'cargo-zone-backend',
    });

    app.decorate('db', pool);

    app.addHook('onClose', async () => {
      await pool.end();
    });
  },
  {
    name: 'database',
    fastify: '5.x',
  },
);
