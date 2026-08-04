import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { Pool } from 'pg';

import { env } from '../src/config/env.js';

const migrationsDirectory = fileURLToPath(
  new URL('./migrations/', import.meta.url),
);

async function runMigrations(): Promise<void> {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 1,
    application_name: 'cargo-zone-migrator',
  });
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name varchar(255) PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const migrationFiles = (await readdir(migrationsDirectory))
      .filter((fileName) => fileName.endsWith('.sql'))
      .sort();

    for (const fileName of migrationFiles) {
      const applied = await client.query<{ name: string }>(
        'SELECT name FROM schema_migrations WHERE name = $1',
        [fileName],
      );

      if (applied.rowCount === 1) {
        continue;
      }

      const migrationSql = await readFile(
        new URL(`./migrations/${fileName}`, import.meta.url),
        'utf8',
      );

      await client.query('BEGIN');
      try {
        await client.query(migrationSql);
        await client.query(
          'INSERT INTO schema_migrations (name) VALUES ($1)',
          [fileName],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

void runMigrations().catch((error: unknown) => {
  console.error('Database migration failed.', error);
  process.exitCode = 1;
});
