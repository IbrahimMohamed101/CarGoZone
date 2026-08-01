import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fp from 'fastify-plugin';

export const swaggerPlugin = fp(
  async (app) => {
    await app.register(swagger, {
      openapi: {
        info: {
          title: 'Car Go Zone API',
          description: 'Car Go Zone backend API.',
          version: '0.1.0',
        },
        servers: [{ url: 'http://localhost:3000' }],
        tags: [
          { name: 'health', description: 'Service health endpoints.' },
          { name: 'shipments', description: 'Shipment operations.' },
        ],
      },
    });

    await app.register(swaggerUi, {
      routePrefix: '/docs',
    });
  },
  {
    name: 'swagger',
    fastify: '5.x',
  },
);
