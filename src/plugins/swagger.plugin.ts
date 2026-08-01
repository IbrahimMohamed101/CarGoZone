import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fp from 'fastify-plugin';

import { env } from '../config/env.js';

export const swaggerPlugin = fp(
  async (app) => {
    await app.register(swagger, {
      openapi: {
        info: {
          title: 'Car Go Zone API',
          description: 'Car Go Zone backend API.',
          version: '0.1.0',
        },
        tags: [
          { name: 'health', description: 'Service health endpoints.' },
          { name: 'shipments', description: 'Shipment operations.' },
        ],
      },
    });

    if (env.NODE_ENV === 'development') {
      await app.register(swaggerUi, {
        routePrefix: '/docs',
      });
    }
  },
  {
    name: 'swagger',
    fastify: '5.x',
  },
);
