import type { CurrentUser } from '../../../types/fastify.js';
import type {
  DeliveryMethod,
  PickupMethod,
  ShipmentSource,
} from '../domain/shipment.js';

export interface ContactInput {
  fullName: string;
  phone: string;
  email: string | undefined;
  preferredLanguage: string | undefined;
}

export interface AddressedPartyInput extends ContactInput {
  countryCode: string;
  cityName: string;
  areaName: string | undefined;
  addressText: string;
  addressNotes: string | undefined;
}

export interface ParcelInput {
  categoryId: string;
  description: string;
  estimatedWeightGrams: number | undefined;
  estimatedLengthCm: number | undefined;
  estimatedWidthCm: number | undefined;
  estimatedHeightCm: number | undefined;
  isFragile: boolean;
}

export interface CreateShipmentCommand {
  actor: CurrentUser;
  requestId: string;
  idempotencyKey: string;
  source: ShipmentSource;
  originBranchId: string;
  destinationBranchId: string;
  requestedPickupMethod: PickupMethod;
  requestedDeliveryMethod: DeliveryMethod;
  requester: ContactInput;
  sender: AddressedPartyInput;
  receiver: AddressedPartyInput;
  parcels: ParcelInput[];
  customerNote: string | undefined;
}

export interface CreateShipmentResult {
  shipmentId: string;
  trackingNumber: string;
  status: 'NEW';
}
