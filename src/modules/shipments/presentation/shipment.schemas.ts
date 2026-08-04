import { Type } from '@fastify/type-provider-typebox';

import { errorResponseSchema } from '../../../shared/types/error-response.js';

const optionalTrimmedString = (maxLength: number) =>
  Type.Optional(Type.String({ minLength: 1, maxLength }));

const contactProperties = {
  fullName: Type.String({ minLength: 2, maxLength: 200 }),
  phone: Type.String({ minLength: 8, maxLength: 40 }),
  email: Type.Optional(Type.String({ format: 'email', maxLength: 255 })),
  preferredLanguage: Type.Optional(
    Type.Union([
      Type.Literal('ar'),
      Type.Literal('en'),
      Type.Literal('ru'),
    ]),
  ),
};

const contactSchema = Type.Object(contactProperties, {
  additionalProperties: false,
});

const addressedPartySchema = Type.Object(
  {
    ...contactProperties,
    countryCode: Type.String({ minLength: 2, maxLength: 2 }),
    cityName: Type.String({ minLength: 1, maxLength: 120 }),
    areaName: optionalTrimmedString(120),
    addressText: Type.String({ minLength: 3, maxLength: 1_000 }),
    addressNotes: optionalTrimmedString(1_000),
  },
  { additionalProperties: false },
);

const parcelSchema = Type.Object(
  {
    categoryId: Type.String({ format: 'uuid' }),
    description: Type.String({ minLength: 1, maxLength: 1_000 }),
    estimatedWeightGrams: Type.Optional(
      Type.Integer({ minimum: 1, maximum: 1_000_000 }),
    ),
    estimatedLengthCm: Type.Optional(
      Type.Number({ exclusiveMinimum: 0, maximum: 1_000 }),
    ),
    estimatedWidthCm: Type.Optional(
      Type.Number({ exclusiveMinimum: 0, maximum: 1_000 }),
    ),
    estimatedHeightCm: Type.Optional(
      Type.Number({ exclusiveMinimum: 0, maximum: 1_000 }),
    ),
    isFragile: Type.Optional(Type.Boolean({ default: false })),
  },
  { additionalProperties: false },
);

export const createShipmentBodySchema = Type.Object(
  {
    source: Type.Union([
      Type.Literal('whatsapp'),
      Type.Literal('phone'),
      Type.Literal('walk_in'),
      Type.Literal('employee'),
    ]),
    originBranchId: Type.String({ format: 'uuid' }),
    destinationBranchId: Type.String({ format: 'uuid' }),
    requestedPickupMethod: Type.Union([
      Type.Literal('customer_to_branch'),
      Type.Literal('courier_from_customer'),
      Type.Literal('not_decided'),
    ]),
    requestedDeliveryMethod: Type.Union([
      Type.Literal('receiver_from_branch'),
      Type.Literal('company_courier'),
      Type.Literal('external_partner'),
      Type.Literal('not_decided'),
    ]),
    requester: contactSchema,
    sender: addressedPartySchema,
    receiver: addressedPartySchema,
    parcels: Type.Array(parcelSchema, { minItems: 1, maxItems: 50 }),
    customerNote: optionalTrimmedString(2_000),
  },
  { additionalProperties: false },
);

export const createShipmentHeadersSchema = Type.Object(
  {
    'idempotency-key': Type.Optional(
      Type.String({ minLength: 8, maxLength: 200 }),
    ),
  },
  { additionalProperties: true },
);

export const createShipmentSuccessSchema = Type.Object({
  ok: Type.Literal(true),
  data: Type.Object({
    shipmentId: Type.String({ format: 'uuid' }),
    trackingNumber: Type.String(),
    status: Type.Literal('NEW'),
  }),
});

export const createShipmentResponseSchemas = {
  201: createShipmentSuccessSchema,
  400: errorResponseSchema,
  401: errorResponseSchema,
  403: errorResponseSchema,
  404: errorResponseSchema,
  409: errorResponseSchema,
  422: errorResponseSchema,
  500: errorResponseSchema,
} as const;
