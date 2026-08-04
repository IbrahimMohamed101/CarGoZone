import { assertCanCreateShipment } from '../../../shared/auth/authorization.js';
import { createRequestHash } from '../../../shared/utils/request-hash.js';
import { normalizePhone } from '../../contacts/domain/normalize-phone.js';
import {
  ShipmentDraft,
  type ShipmentPartyDraft,
} from '../domain/shipment.js';
import type { CreateShipmentUnitOfWork } from './create-shipment.port.js';
import type {
  AddressedPartyInput,
  ContactInput,
  CreateShipmentCommand,
  CreateShipmentResult,
} from './create-shipment.types.js';

function trimToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed !== undefined && trimmed.length > 0 ? trimmed : undefined;
}

function normalizeContact(input: ContactInput): ShipmentPartyDraft {
  return {
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    normalizedPhone: normalizePhone(input.phone),
    email: trimToUndefined(input.email),
    preferredLanguage: trimToUndefined(input.preferredLanguage),
    countryCode: undefined,
    cityName: undefined,
    areaName: undefined,
    addressText: undefined,
    addressNotes: undefined,
  };
}

function normalizeAddressedParty(
  input: AddressedPartyInput,
): ShipmentPartyDraft {
  return {
    ...normalizeContact(input),
    countryCode: input.countryCode.trim().toUpperCase(),
    cityName: input.cityName.trim(),
    areaName: trimToUndefined(input.areaName),
    addressText: input.addressText.trim(),
    addressNotes: trimToUndefined(input.addressNotes),
  };
}

export class CreateShipmentUseCase {
  constructor(private readonly unitOfWork: CreateShipmentUnitOfWork) {}

  async execute(command: CreateShipmentCommand): Promise<CreateShipmentResult> {
    assertCanCreateShipment(command.actor, command.originBranchId);

    const shipment = ShipmentDraft.create({
      source: command.source,
      originBranchId: command.originBranchId,
      destinationBranchId: command.destinationBranchId,
      requestedPickupMethod: command.requestedPickupMethod,
      requestedDeliveryMethod: command.requestedDeliveryMethod,
      requester: normalizeContact(command.requester),
      sender: normalizeAddressedParty(command.sender),
      receiver: normalizeAddressedParty(command.receiver),
      parcels: command.parcels,
      customerNote: command.customerNote,
    });

    const requestHash = createRequestHash({
      source: command.source,
      originBranchId: command.originBranchId,
      destinationBranchId: command.destinationBranchId,
      requestedPickupMethod: command.requestedPickupMethod,
      requestedDeliveryMethod: command.requestedDeliveryMethod,
      requester: command.requester,
      sender: command.sender,
      receiver: command.receiver,
      parcels: command.parcels,
      customerNote: command.customerNote,
    });

    return this.unitOfWork.execute({
      actor: command.actor,
      requestId: command.requestId,
      idempotencyKey: command.idempotencyKey,
      requestHash,
      shipment,
    });
  }
}
