import { Type, type TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyInstance, FastifyPluginCallback } from 'fastify';

import { AppError } from '../../shared/errors/app-error.js';
import { ErrorCode } from '../../shared/errors/error-codes.js';
import { errorResponseSchema } from '../../shared/types/error-response.js';

const successSchema = Type.Object({
  ok: Type.Literal(true),
  status: Type.String(),
});

const readinessSchema = Type.Object({
  ok: Type.Literal(true),
  status: Type.Literal('ready'),
  database: Type.Literal('connected'),
});

const healthSchema = Type.Object({
  ok: Type.Literal(true),
  status: Type.Literal('healthy'),
  checks: Type.Object({
    database: Type.Literal('ready'),
  }),
});

async function requireDatabase(app: FastifyInstance): Promise<void> {
  try {
    await app.checkDatabase();
  } catch (cause) {
    throw new AppError({
      code: ErrorCode.databaseUnavailable,
      message: 'The database is not ready.',
      statusCode: 503,
      cause,
    });
  }
}

export const healthModule: FastifyPluginCallback = (app, _options, done) => {
  const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

  typedApp.get(
    '/health',
    {
      schema: {
        tags: ['health'],
        response: { 200: healthSchema, 503: errorResponseSchema },
      },
    },
    async () => {
      await requireDatabase(app);
      return {
        ok: true,
        status: 'healthy',
        checks: { database: 'ready' },
      } as const;
    },
  );

  typedApp.get(
    '/health/live',
    {
      schema: {
        tags: ['health'],
        response: { 200: successSchema },
      },
    },
    () => ({ ok: true, status: 'alive' }) as const,
  );

  typedApp.get(
    '/health/ready',
    {
      schema: {
        tags: ['health'],
        response: { 200: readinessSchema, 503: errorResponseSchema },
      },
    },
    async () => {
      await requireDatabase(app);

      return {
        ok: true,
        status: 'ready',
        database: 'connected',
      } as const;
    },
  );
  done();
};
