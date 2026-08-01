import fp from 'fastify-plugin';

import { AppError } from '../shared/errors/app-error.js';

export const errorHandlerPlugin = fp(
  async (app) => {
    app.setErrorHandler((error, request, reply) => {
      if (error.validation) {
        return reply.status(400).send({
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'The request data is invalid.',
            details: error.validation,
          },
          requestId: request.id,
        });
      }

      if (error instanceof AppError) {
        return reply.status(error.statusCode).send({
          ok: false,
          error: {
            code: error.code,
            message: error.message,
            details: error.details,
          },
          requestId: request.id,
        });
      }

      request.log.error({ err: error }, 'unhandled error');

      return reply.status(500).send({
        ok: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred.',
        },
        requestId: request.id,
      });
    });
  },
  {
    name: 'error-handler',
    fastify: '5.x',
  },
);
