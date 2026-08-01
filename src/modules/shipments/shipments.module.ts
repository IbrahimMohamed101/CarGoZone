import type { FastifyPluginAsync } from 'fastify';

/**
 * Composition root for the Shipments business module.
 * Routes, use cases, and infrastructure adapters will be registered here
 * as complete vertical slices are implemented.
 */
export const shipmentsModule: FastifyPluginAsync = async () => {
  // Intentionally empty in the foundation commit.
};
