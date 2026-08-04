import type { FastifyPluginAsync } from 'fastify';

import { CreateShipmentUseCase } from './application/create-shipment.use-case.js';
import { PostgresCreateShipmentUnitOfWork } from './infrastructure/postgres-create-shipment.unit-of-work.js';
import { shipmentRoutes } from './presentation/shipment.routes.js';

/** Composition root for the Shipments business module. */
export const shipmentsModule: FastifyPluginAsync = async (app) => {
  const unitOfWork = new PostgresCreateShipmentUnitOfWork(app.db);
  const createShipmentUseCase = new CreateShipmentUseCase(unitOfWork);

  await app.register(shipmentRoutes, { createShipmentUseCase });
};
