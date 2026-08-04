import { describe, expect, it } from 'vitest';

import type {
  CreateShipmentUnitOfWork,
  PersistShipmentRequest,
} from '../../src/modules/shipments/application/create-shipment.port.js';
import type { CreateShipmentResult } from '../../src/modules/shipments/application/create-shipment.types.js';
import { CreateShipmentUseCase } from '../../src/modules/shipments/application/create-shipment.use-case.js';
import { AppError } from '../../src/shared/errors/app-error.js';

class FakeUnitOfWork implements CreateShipmentUnitOfWork {
  request: PersistShipmentRequest | undefined;

  execute(request: PersistShipmentRequest): Promise<CreateShipmentResult> {
    this.request = request;
    return Promise.resolve({
      shipmentId: request.shipment.id,
      trackingNumber: 'CGZ-2026-000001',
      status: 'NEW',
    });
  }
}

function createCommand() {
  return {
    actor: {
      id: '00000000-0000-4000-8000-000000000100',
      roles: ['office_employee'],
      branchIds: ['00000000-0000-4000-8000-000000000010'],
    },
    requestId: 'req-1',
    idempotencyKey: 'shipment-test-key',
    source: 'whatsapp' as const,
    originBranchId: '00000000-0000-4000-8000-000000000010',
    destinationBranchId: '00000000-0000-4000-8000-000000000020',
    requestedPickupMethod: 'customer_to_branch' as const,
    requestedDeliveryMethod: 'receiver_from_branch' as const,
    requester: {
      fullName: 'Ahmed Mohamed',
      phone: '+201000000000',
      email: undefined,
      preferredLanguage: 'ar',
    },
    sender: {
      fullName: 'Ahmed Mohamed',
      phone: '+201000000000',
      email: undefined,
      preferredLanguage: 'ar',
      countryCode: 'EG',
      cityName: 'Giza',
      areaName: undefined,
      addressText: 'Al Haram',
      addressNotes: undefined,
    },
    receiver: {
      fullName: 'Ivan Petrov',
      phone: '+79990000000',
      email: undefined,
      preferredLanguage: 'ru',
      countryCode: 'RU',
      cityName: 'Moscow',
      areaName: undefined,
      addressText: 'Moscow',
      addressNotes: undefined,
    },
    parcels: [
      {
        categoryId: '00000000-0000-4000-8000-000000000030',
        description: 'Personal clothes',
        estimatedWeightGrams: 5_000,
        estimatedLengthCm: undefined,
        estimatedWidthCm: undefined,
        estimatedHeightCm: undefined,
        isFragile: false,
      },
    ],
    customerNote: undefined,
  };
}

describe('CreateShipmentUseCase', () => {
  it('lets an office employee create from an assigned branch', async () => {
    const unitOfWork = new FakeUnitOfWork();
    const useCase = new CreateShipmentUseCase(unitOfWork);

    const result = await useCase.execute(createCommand());

    expect(result.status).toBe('NEW');
    expect(unitOfWork.request?.shipment.sender.normalizedPhone).toBe(
      '+201000000000',
    );
  });

  it('rejects an office employee outside the origin branch', async () => {
    const unitOfWork = new FakeUnitOfWork();
    const useCase = new CreateShipmentUseCase(unitOfWork);
    const command = createCommand();
    command.actor.branchIds = [];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(AppError);
    expect(unitOfWork.request).toBeUndefined();
  });

  it('lets an administrator create for any active branch', async () => {
    const unitOfWork = new FakeUnitOfWork();
    const useCase = new CreateShipmentUseCase(unitOfWork);
    const command = createCommand();
    command.actor.roles = ['admin'];
    command.actor.branchIds = [];

    await expect(useCase.execute(command)).resolves.toMatchObject({
      status: 'NEW',
    });
  });
});
