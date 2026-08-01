import fp from 'fastify-plugin';

export const requestContextPlugin = fp(
  async (app) => {
    app.decorateRequest('startedAt', 0);
    app.decorateRequest('currentUser', null);

    app.addHook('onRequest', async (request) => {
      request.startedAt = Date.now();
    });

    app.addHook('onResponse', async (request, reply) => {
      request.log.info(
        {
          requestId: request.id,
          method: request.method,
          url: request.url,
          statusCode: reply.statusCode,
          durationMs: Date.now() - request.startedAt,
        },
        'request completed',
      );
    });
  },
  {
    name: 'request-context',
    fastify: '5.x',
  },
);
