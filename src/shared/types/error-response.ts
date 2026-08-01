import { Type, type Static } from '@fastify/type-provider-typebox';

export const errorResponseSchema = Type.Object(
  {
    ok: Type.Literal(false),
    error: Type.Object(
      {
        code: Type.String(),
        message: Type.String(),
      },
      { additionalProperties: false },
    ),
    requestId: Type.String(),
  },
  { additionalProperties: false },
);

export type ErrorResponse = Static<typeof errorResponseSchema>;
