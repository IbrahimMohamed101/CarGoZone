import { describe, expect, it } from 'vitest';

import { createTestApp } from '../helpers/app.js';

describe('GET /health/live', () => {
  it('returns the liveness state without requiring a database query', async () => {
    const app = await createTestApp();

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
