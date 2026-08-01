import { afterEach, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://cargo_zone:cargo_zone_password@localhost:5432/cargo_zone';

import { buildApp } from '../../src/app.js';

const openApps: Awaited<ReturnType<typeof buildApp>>[] = [];

afterEach(async () => {
  await Promise.all(openApps.splice(0).map(async (app) => app.close()));
});

describe('GET /health/live', () => {
  it('returns the liveness state without requiring a database query', async () => {
    const app = await buildApp();
    openApps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/health/live',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ok: true,
      status: 'alive',
    });
  });
});
