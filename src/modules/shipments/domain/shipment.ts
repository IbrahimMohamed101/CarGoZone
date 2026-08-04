import { randomUUID } from 'node:crypto';

import { AppError } from '../../../shared/errors/app-error.js';
import { ErrorCode } from '../../../shared/errors/error-codes.js';

export const ShipmentStatus = {
  new: 'NEW',
} as const;

export type ShipmentSource = 'whatsapp' | 'phone' | 'walk_in' | 'employee';
export type PickupMethod =
  | 'customer_to_branch'
  | 'courier_from_customer'
  | 'not_decided';
export type DeliveryMethod =
  | 'receiver_from_branch'
  | 'company_courier'
  | 'external_partner'
  | 'not_decided';

export interface ShipmentPartyDraft {
  fullName: string;
  phone: string;
  normalizedPhone: string;
  email: string | undefined;
  preferredLanguage: string | undefined;
  countryCode: string | undefined;
  cityName: string | undefined;
  areaName: string | undefined;
  addressText: string | undefined;
  addressNotes: string | undefined;
}

export interface ExpectedParcelDraftInput {
  categoryId: string;
  description: string;
  estimatedWeightGrams: number | undefined;
  estimatedLengthCm: number | undefined;
  estimatedWidthCm: number | undefined;
  estimatedHeightCm: number | undefined;
  isFragile: boolean;
}

export interface ExpectedParcelDraft extends ExpectedParcelDraftInput {
  id: string;
  sequenceNumber: number;
}

export interface CreateShipmentDraftInput {
  source: ShipmentSource;
  originBranchId: string;
  destinationBranchId: string;
  requestedPickupMethod: PickupMethod;
  requestedDeliveryMethod: DeliveryMethod;
  requester: ShipmentPartyDraft;
  sender: ShipmentPartyDraft;
  receiver: ShipmentPartyDraft;
  parcels: ExpectedParcelDraftInput[];
  customerNote: string | undefined;
}

export class ShipmentDraft {
  readonly id: string;
  readonly status = ShipmentStatus.new;
  readonly source: ShipmentSource;
  readonly originBranchId: string;
  readonly destinationBranchId: string;
  readonly requestedPickupMethod: PickupMethod;
  readonly requestedDeliveryMethod: DeliveryMethod;
  readonly requester: ShipmentPartyDraft;
  readonly sender: ShipmentPartyDraft;
  readonly receiver: ShipmentPartyDraft;
  readonly parcels: ExpectedParcelDraft[];
  readonly customerNote: string | undefined;

  private constructor(input: CreateShipmentDraftInput) {
    this.id = randomUUID();
    this.source = input.source;
    this.originBranchId = input.originBranchId;
    this.destinationBranchId = input.destinationBranchId;
    this.requestedPickupMethod = input.requestedPickupMethod;
    this.requestedDeliveryMethod = input.requestedDeliveryMethod;
    this.requester = input.requester;
    this.sender = input.sender;
    this.receiver = input.receiver;
    const trimmedCustomerNote = input.customerNote?.trim();
    this.customerNote =
      trimmedCustomerNote !== undefined && trimmedCustomerNote.length > 0
        ? trimmedCustomerNote
        : undefined;
    this.parcels = input.parcels.map((parcel, index) => ({
      ...parcel,
      id: randomUUID(),
      description: parcel.description.trim(),
      sequenceNumber: index + 1,
    }));
  }

  static create(input: CreateShipmentDraftInput): ShipmentDraft {
    if (input.parcels.length === 0) {
      throw new AppError({
        code: ErrorCode.shipmentRequiresParcel,
        message: 'A shipment requires at least one parcel.',
        statusCode: 422,
      });
    }

    for (const parcel of input.parcels) {
      if (parcel.description.trim().length === 0) {
        throw new AppError({
          code: ErrorCode.parcelDescriptionRequired,
          message: 'Every parcel requires a free-text description.',
          statusCode: 422,
        });
      }

      if (
        parcel.estimatedWeightGrams !== undefined &&
        parcel.estimatedWeightGrams <= 0
      ) {
        throw new AppError({
          code: ErrorCode.invalidParcelWeight,
          message: 'Estimated parcel weight must be greater than zero.',
          statusCode: 422,
        });
      }
    }

    return new ShipmentDraft(input);
  }
}
