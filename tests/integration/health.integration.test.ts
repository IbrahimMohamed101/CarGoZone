import { describe, expect, it } from 'vitest';

import { createTestApp } from '../helpers/app.js';

describe('database-backed health endpoints', () => {
  it('reports readiness when PostgreSQL accepts queries', async () => {
    const app = await createTestApp();

    const response = await app.inject({ method: 'GET', url: '/health/ready' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ok: true,
      status: 'ready',
      database: 'connected',
    });
  });

  it('returns the overall health summary', async () => {
    const app = await createTestApp();

    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ok: true,
      status: 'healthy',
      checks: { database: 'ready' },
    });
  });
});
