import fp from 'fastify-plugin';
import type { FastifyPluginCallback } from 'fastify';

import { AppError } from '../shared/errors/app-error.js';
import { ErrorCode } from '../shared/errors/error-codes.js';

function isValidationError(error: unknown): error is { validation: unknown } {
  return typeof error === 'object' && error !== null && 'validation' in error;
}

export const errorHandlerPlugin = fp(
  ((app, _options, done) => {
    app.setErrorHandler((error, request, reply) => {
      if (isValidationError(error)) {
        return reply.status(400).send({
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'The request data is invalid.',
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

    app.setNotFoundHandler((request, reply) =>
      reply.status(404).send({
        ok: false,
        error: {
          code: ErrorCode.notFound,
          message: 'The requested route was not found.',
        },
        requestId: request.id,
      }),
    );
    done();
  }) satisfies FastifyPluginCallback,
  {
    name: 'error-handler',
    fastify: '5.x',
  },
);
