import type { CurrentUser } from '../../../types/fastify.js';
import type { ShipmentDraft } from '../domain/shipment.js';
import type { CreateShipmentResult } from './create-shipment.types.js';

export interface PersistShipmentRequest {
  actor: CurrentUser;
  requestId: string;
  idempotencyKey: string;
  requestHash: string;
  shipment: ShipmentDraft;
}

/**
 * Use-case-specific transaction boundary.
 *
 * The implementation coordinates the module-owned writes that must commit or
 * roll back together for the Create Shipment vertical slice.
 */
export interface CreateShipmentUnitOfWork {
  execute(request: PersistShipmentRequest): Promise<CreateShipmentResult>;
}
