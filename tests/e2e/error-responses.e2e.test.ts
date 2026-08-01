import { describe, expect, it } from 'vitest';

import { createTestApp } from '../helpers/app.js';

describe('HTTP error contract', () => {
  it('returns the unified shape for an unknown route', async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: 'GET',
      url: '/does-not-exist',
    });
    const body = response.json<{
      ok: boolean;
      error: { code: string; message: string };
      requestId: string;
    }>();

    expect(response.statusCode).toBe(404);
    expect(body).toEqual({
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested route was not found.',
      },
      requestId: body.requestId,
    });
  });

  it('preserves a supplied x-request-id', async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: 'GET',
      url: '/does-not-exist',
      headers: { 'x-request-id': 'test-request-id' },
    });

    expect(response.json<{ requestId: string }>().requestId).toBe(
      'test-request-id',
    );
  });
});
