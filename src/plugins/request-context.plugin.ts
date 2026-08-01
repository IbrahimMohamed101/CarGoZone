import fp from 'fastify-plugin';
import type { FastifyPluginCallback } from 'fastify';

import { elapsedMilliseconds } from '../shared/utils/elapsed-time.js';

export const requestContextPlugin = fp(
  ((app, _options, done) => {
    app.decorateRequest('startedAt', 0n);
    app.decorateRequest('currentUser', null);

    app.addHook('onRequest', (request, _reply, hookDone) => {
      request.startedAt = process.hrtime.bigint();
      hookDone();
    });

    app.addHook('onResponse', (request, reply, hookDone) => {
      request.log.info(
        {
          requestId: request.id,
          method: request.method,
          url: request.url,
          statusCode: reply.statusCode,
          durationMs: elapsedMilliseconds(request.startedAt),
        },
        'request completed',
      );
      hookDone();
    });
    done();
  }) satisfies FastifyPluginCallback,
  {
    name: 'request-context',
    fastify: '5.x',
  },
);
