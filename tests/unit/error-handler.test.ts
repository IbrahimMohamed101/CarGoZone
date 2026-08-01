import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';

import { errorHandlerPlugin } from '../../src/plugins/error-handler.plugin.js';
import { AppError } from '../../src/shared/errors/app-error.js';

const openApps: FastifyInstance[] = [];

async function createErrorTestApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, requestIdHeader: 'x-request-id' });
  openApps.push(app);
  await app.register(errorHandlerPlugin);

  app.post(
    '/validated',
    {
      schema: {
        body: {
          type: 'object',
          required: ['name'],
          properties: { name: { type: 'string' } },
          additionalProperties: false,
        },
      },
    },
    () => ({ ok: true }),
  );
  app.get('/expected', () => {
    throw new AppError({
      code: 'SHIPMENT_CONFLICT',
      message: 'The shipment conflicts with the current state.',
      statusCode: 409,
    });
  });
  app.get('/unexpected', () => {
    throw new Error('internal detail');
  });

  await app.ready();
  return app;
}

afterEach(async () => {
  await Promise.all(openApps.splice(0).map(async (app) => app.close()));
});

describe('error handler', () => {
  it('normalizes validation errors', async () => {
    const app = await createErrorTestApp();
    const response = await app.inject({
      method: 'POST',
      url: '/validated',
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(response.json<{ error: { code: string } }>().error.code).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('preserves the safe AppError contract', async () => {
    const app = await createErrorTestApp();
    const response = await app.inject({ method: 'GET', url: '/expected' });

    expect(response.statusCode).toBe(409);
    expect(
      response.json<{ error: { code: string; message: string } }>().error,
    ).toEqual({
      code: 'SHIPMENT_CONFLICT',
      message: 'The shipment conflicts with the current state.',
    });
  });

  it('does not expose unexpected internal details', async () => {
    const app = await createErrorTestApp();
    const response = await app.inject({ method: 'GET', url: '/unexpected' });
    const body = response.json<{ error: { code: string; message: string } }>();

    expect(response.statusCode).toBe(500);
    expect(body.error).toEqual({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    });
    expect(response.body).not.toContain('internal detail');
  });
});
