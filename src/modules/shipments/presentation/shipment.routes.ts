import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { FastifyPluginCallback } from 'fastify';

import { requireAuthenticatedUser } from '../../../shared/auth/authorization.js';
import { AppError } from '../../../shared/errors/app-error.js';
import { ErrorCode } from '../../../shared/errors/error-codes.js';
import type { CreateShipmentUseCase } from '../application/create-shipment.use-case.js';
import {
  createShipmentBodySchema,
  createShipmentHeadersSchema,
  createShipmentResponseSchemas,
} from './shipment.schemas.js';

interface ShipmentRoutesOptions {
  createShipmentUseCase: CreateShipmentUseCase;
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export const shipmentRoutes: FastifyPluginCallback<ShipmentRoutesOptions> = (
  app,
  options,
  done,
) => {
  const typedApp = app.withTypeProvider<TypeBoxTypeProvider>();

  typedApp.post(
    '/',
    {
      prefixTrailingSlash: 'no-slash',
      schema: {
        tags: ['shipments'],
        summary: 'Create a shipment request',
        description:
          'Internal V1 endpoint for administrators and office employees. Authentication is supplied by the Identity module; development headers are accepted outside production only.',
        headers: createShipmentHeadersSchema,
        body: createShipmentBodySchema,
        response: createShipmentResponseSchemas,
      },
    },
    async (request, reply) => {
      const actor = requireAuthenticatedUser(request.currentUser);
      const idempotencyKey = firstHeader(
        request.headers['idempotency-key'],
      )?.trim();

      if (idempotencyKey === undefined || idempotencyKey.length === 0) {
        throw new AppError({
          code: ErrorCode.idempotencyKeyRequired,
          message: 'The Idempotency-Key header is required.',
          statusCode: 400,
        });
      }

      const result = await options.createShipmentUseCase.execute({
        actor,
        requestId: request.id,
        idempotencyKey,
        source: request.body.source,
        originBranchId: request.body.originBranchId,
        destinationBranchId: request.body.destinationBranchId,
        requestedPickupMethod: request.body.requestedPickupMethod,
        requestedDeliveryMethod: request.body.requestedDeliveryMethod,
        requester: {
          fullName: request.body.requester.fullName,
          phone: request.body.requester.phone,
          email: request.body.requester.email,
          preferredLanguage: request.body.requester.preferredLanguage,
        },
        sender: {
          fullName: request.body.sender.fullName,
          phone: request.body.sender.phone,
          email: request.body.sender.email,
          preferredLanguage: request.body.sender.preferredLanguage,
          countryCode: request.body.sender.countryCode,
          cityName: request.body.sender.cityName,
          areaName: request.body.sender.areaName,
          addressText: request.body.sender.addressText,
          addressNotes: request.body.sender.addressNotes,
        },
        receiver: {
          fullName: request.body.receiver.fullName,
          phone: request.body.receiver.phone,
          email: request.body.receiver.email,
          preferredLanguage: request.body.receiver.preferredLanguage,
          countryCode: request.body.receiver.countryCode,
          cityName: request.body.receiver.cityName,
          areaName: request.body.receiver.areaName,
          addressText: request.body.receiver.addressText,
          addressNotes: request.body.receiver.addressNotes,
        },
        parcels: request.body.parcels.map((parcel) => ({
          categoryId: parcel.categoryId,
          description: parcel.description,
          estimatedWeightGrams: parcel.estimatedWeightGrams,
          estimatedLengthCm: parcel.estimatedLengthCm,
          estimatedWidthCm: parcel.estimatedWidthCm,
          estimatedHeightCm: parcel.estimatedHeightCm,
          isFragile: parcel.isFragile ?? false,
        })),
        customerNote: request.body.customerNote,
      });

      return reply.status(201).send({ ok: true, data: result });
    },
  );

  done();
};
