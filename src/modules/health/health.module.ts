import {
  Type,
  type TypeBoxTypeProvider,
} from '@fastify/type-provider-typebox';
import type { FastifyPluginAsync } from 'fastify';

const successSchema = Type.Object({
  ok: Type.Literal(true),
  status: Type.String(),
});

const readinessSchema = Type.Object({
  ok: Type.Literal(true),
  status: Type.Literal('ready'),
  database: Type.Literal('connected'),
});

export const healthModule: FastifyPluginAsync = async (app) => {
  const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

  typedApp.get(
    '/live',
    {
      schema: {
        tags: ['health'],
        response: { 200: successSchema },
      },
    },
    async () => ({ ok: true, status: 'alive' }),
  );

  typedApp.get(
    '/ready',
    {
      schema: {
        tags: ['health'],
        response: { 200: readinessSchema },
      },
    },
    async () => {
      await app.db.query('select 1');

      return {
        ok: true,
        status: 'ready',
        database: 'connected',
      };
    },
  );
};
