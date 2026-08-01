import fp from 'fastify-plugin';
import type { FastifyPluginCallback } from 'fastify';
import { Pool } from 'pg';

import { env } from '../config/env.js';

export const databasePlugin = fp(
  ((app, _options, done) => {
    const pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: env.DB_POOL_MAX,
      application_name: 'cargo-zone-backend',
    });

    app.decorate('db', pool);
    app.decorate('checkDatabase', async () => {
      await pool.query('SELECT 1');
    });

    app.addHook('onClose', async () => {
      await pool.end();
    });
    done();
  }) satisfies FastifyPluginCallback,
  {
    name: 'database',
    fastify: '5.x',
  },
);
