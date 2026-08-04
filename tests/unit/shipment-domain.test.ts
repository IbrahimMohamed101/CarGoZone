import { describe, expect, it } from 'vitest';

import { ShipmentDraft } from '../../src/modules/shipments/domain/shipment.js';
import { AppError } from '../../src/shared/errors/app-error.js';

const party = {
  fullName: 'Ahmed Mohamed',
  phone: '+201000000000',
  normalizedPhone: '+201000000000',
  email: undefined,
  preferredLanguage: 'ar',
  countryCode: 'EG',
  cityName: 'Giza',
  areaName: undefined,
  addressText: 'Al Haram',
  addressNotes: undefined,
};

describe('ShipmentDraft', () => {
  it('creates a new shipment with ordered expected parcels', () => {
    const shipment = ShipmentDraft.create({
      source: 'whatsapp',
      originBranchId: '00000000-0000-4000-8000-000000000010',
      destinationBranchId: '00000000-0000-4000-8000-000000000020',
      requestedPickupMethod: 'customer_to_branch',
      requestedDeliveryMethod: 'receiver_from_branch',
      requester: party,
      sender: party,
      receiver: { ...party, phone: '+79990000000' },
      parcels: [
        {
          categoryId: '00000000-0000-4000-8000-000000000030',
          description: '  Personal clothes  ',
          estimatedWeightGrams: 5_000,
          estimatedLengthCm: undefined,
          estimatedWidthCm: undefined,
          estimatedHeightCm: undefined,
          isFragile: false,
        },
      ],
      customerNote: undefined,
    });

    expect(shipment.status).toBe('NEW');
    expect(shipment.parcels).toHaveLength(1);
    expect(shipment.parcels[0]?.sequenceNumber).toBe(1);
    expect(shipment.parcels[0]?.description).toBe('Personal clothes');
  });

  it('rejects a shipment without parcels', () => {
    expect(() =>
      ShipmentDraft.create({
        source: 'phone',
        originBranchId: '00000000-0000-4000-8000-000000000010',
        destinationBranchId: '00000000-0000-4000-8000-000000000020',
        requestedPickupMethod: 'not_decided',
        requestedDeliveryMethod: 'not_decided',
        requester: party,
        sender: party,
        receiver: party,
        parcels: [],
        customerNote: undefined,
      }),
    ).toThrowError(AppError);
  });

  it('rejects a blank parcel description', () => {
    expect(() =>
      ShipmentDraft.create({
        source: 'walk_in',
        originBranchId: '00000000-0000-4000-8000-000000000010',
        destinationBranchId: '00000000-0000-4000-8000-000000000020',
        requestedPickupMethod: 'customer_to_branch',
        requestedDeliveryMethod: 'receiver_from_branch',
        requester: party,
        sender: party,
        receiver: party,
        parcels: [
          {
            categoryId: '00000000-0000-4000-8000-000000000030',
            description: '   ',
            estimatedWeightGrams: undefined,
            estimatedLengthCm: undefined,
            estimatedWidthCm: undefined,
            estimatedHeightCm: undefined,
            isFragile: false,
          },
        ],
        customerNote: undefined,
      }),
    ).toThrowError(AppError);
  });
});
