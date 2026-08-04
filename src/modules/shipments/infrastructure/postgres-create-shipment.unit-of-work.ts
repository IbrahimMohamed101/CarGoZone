import { randomUUID } from 'node:crypto';

import type { Pool, PoolClient } from 'pg';

import { AppError } from '../../../shared/errors/app-error.js';
import { ErrorCode } from '../../../shared/errors/error-codes.js';
import type {
  CreateShipmentUnitOfWork,
  PersistShipmentRequest,
} from '../application/create-shipment.port.js';
import type { CreateShipmentResult } from '../application/create-shipment.types.js';
import type { ShipmentPartyDraft } from '../domain/shipment.js';

interface IdRow {
  id: string;
}

interface StatusRow {
  id: string;
}

interface SequenceRow {
  value: string;
}

interface IdempotencyRow {
  request_hash: string;
  status: 'processing' | 'completed';
  response_body: unknown;
}

interface BranchRow {
  id: string;
  is_active: boolean;
}

function isCreateShipmentResult(value: unknown): value is CreateShipmentResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const result = value as Record<string, unknown>;
  return (
    typeof result.shipmentId === 'string' &&
    typeof result.trackingNumber === 'string' &&
    result.status === 'NEW'
  );
}

async function reserveIdempotencyKey(
  client: PoolClient,
  request: PersistShipmentRequest,
): Promise<CreateShipmentResult | null> {
  const scope = `create-shipment:${request.actor.id}`;
  const inserted = await client.query<IdRow>(
    `
      INSERT INTO idempotency_keys (
        id,
        scope,
        idempotency_key,
        request_hash,
        status,
        expires_at
      )
      VALUES ($1, $2, $3, $4, 'processing', now() + interval '24 hours')
      ON CONFLICT (scope, idempotency_key) DO NOTHING
      RETURNING id
    `,
    [randomUUID(), scope, request.idempotencyKey, request.requestHash],
  );

  if (inserted.rowCount === 1) {
    return null;
  }

  const existing = await client.query<IdempotencyRow>(
    `
      SELECT request_hash, status, response_body
      FROM idempotency_keys
      WHERE scope = $1 AND idempotency_key = $2
    `,
    [scope, request.idempotencyKey],
  );

  const row = existing.rows[0];
  if (row === undefined) {
    throw new AppError({
      code: ErrorCode.requestAlreadyProcessing,
      message: 'A request with this idempotency key is still being processed.',
      statusCode: 409,
    });
  }

  if (row.request_hash !== request.requestHash) {
    throw new AppError({
      code: ErrorCode.idempotencyKeyConflict,
      message: 'This idempotency key was already used with different data.',
      statusCode: 409,
    });
  }

  if (row.status === 'completed' && isCreateShipmentResult(row.response_body)) {
    return row.response_body;
  }

  throw new AppError({
    code: ErrorCode.requestAlreadyProcessing,
    message: 'A request with this idempotency key is still being processed.',
    statusCode: 409,
  });
}

async function requireActiveBranch(
  client: PoolClient,
  branchId: string,
  kind: 'origin' | 'destination',
): Promise<void> {
  const result = await client.query<BranchRow>(
    'SELECT id, is_active FROM branches WHERE id = $1',
    [branchId],
  );
  const branch = result.rows[0];

  if (branch === undefined) {
    throw new AppError({
      code:
        kind === 'origin'
          ? ErrorCode.originBranchNotFound
          : ErrorCode.destinationBranchNotFound,
      message:
        kind === 'origin'
          ? 'The origin branch was not found.'
          : 'The destination branch was not found.',
      statusCode: 404,
    });
  }

  if (!branch.is_active) {
    throw new AppError({
      code: ErrorCode.branchInactive,
      message: 'Both origin and destination branches must be active.',
      statusCode: 422,
    });
  }
}

async function requireActiveParcelCategories(
  client: PoolClient,
  categoryIds: string[],
): Promise<void> {
  const uniqueCategoryIds = [...new Set(categoryIds)];
  const result = await client.query<{ id: string; is_active: boolean }>(
    `
      SELECT id, is_active
      FROM parcel_categories
      WHERE id = ANY($1::uuid[])
    `,
    [uniqueCategoryIds],
  );

  if (result.rows.length !== uniqueCategoryIds.length) {
    throw new AppError({
      code: ErrorCode.parcelCategoryNotFound,
      message: 'One or more parcel categories were not found.',
      statusCode: 404,
    });
  }

  if (result.rows.some((category) => !category.is_active)) {
    throw new AppError({
      code: ErrorCode.parcelCategoryInactive,
      message: 'One or more parcel categories are inactive.',
      statusCode: 422,
    });
  }
}

async function resolveContact(
  client: PoolClient,
  party: ShipmentPartyDraft,
): Promise<string> {
  const contactId = randomUUID();
  const inserted = await client.query<IdRow>(
    `
      INSERT INTO contacts (
        id,
        full_name,
        phone,
        normalized_phone,
        email,
        preferred_language
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (normalized_phone) DO NOTHING
      RETURNING id
    `,
    [
      contactId,
      party.fullName,
      party.phone,
      party.normalizedPhone,
      party.email ?? null,
      party.preferredLanguage ?? 'ar',
    ],
  );

  const created = inserted.rows[0];
  if (created !== undefined) {
    return created.id;
  }

  const existing = await client.query<IdRow>(
    'SELECT id FROM contacts WHERE normalized_phone = $1',
    [party.normalizedPhone],
  );
  const row = existing.rows[0];

  if (row === undefined) {
    throw new AppError({
      code: ErrorCode.internalServerError,
      message: 'The contact could not be resolved.',
      statusCode: 500,
    });
  }

  return row.id;
}

async function nextTrackingNumber(client: PoolClient): Promise<string> {
  const sequence = await client.query<SequenceRow>(
    "SELECT nextval('shipment_tracking_number_seq')::text AS value",
  );
  const row = sequence.rows[0];

  if (row === undefined) {
    throw new AppError({
      code: ErrorCode.trackingNumberGenerationFailed,
      message: 'A tracking number could not be generated.',
      statusCode: 500,
    });
  }

  const year = new Date().getUTCFullYear();
  return `CGZ-${String(year)}-${row.value.padStart(6, '0')}`;
}

async function insertParty(
  client: PoolClient,
  shipmentId: string,
  contactId: string,
  role: 'requester' | 'sender' | 'receiver',
  party: ShipmentPartyDraft,
): Promise<void> {
  await client.query(
    `
      INSERT INTO shipment_parties (
        id,
        shipment_id,
        contact_id,
        role,
        full_name_snapshot,
        phone_snapshot,
        normalized_phone_snapshot,
        email_snapshot,
        country_code_snapshot,
        city_name_snapshot,
        area_name_snapshot,
        address_text_snapshot,
        address_notes_snapshot
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
      )
    `,
    [
      randomUUID(),
      shipmentId,
      contactId,
      role,
      party.fullName,
      party.phone,
      party.normalizedPhone,
      party.email ?? null,
      party.countryCode ?? null,
      party.cityName ?? null,
      party.areaName ?? null,
      party.addressText ?? null,
      party.addressNotes ?? null,
    ],
  );
}

export class PostgresCreateShipmentUnitOfWork implements CreateShipmentUnitOfWork {
  constructor(private readonly pool: Pool) {}

  async execute(
    request: PersistShipmentRequest,
  ): Promise<CreateShipmentResult> {
    const client = await this.pool.connect();
    let transactionOpen = false;

    try {
      await client.query('BEGIN');
      transactionOpen = true;

      const cachedResult = await reserveIdempotencyKey(client, request);
      if (cachedResult !== null) {
        await client.query('COMMIT');
        transactionOpen = false;
        return cachedResult;
      }

      await requireActiveBranch(
        client,
        request.shipment.originBranchId,
        'origin',
      );
      await requireActiveBranch(
        client,
        request.shipment.destinationBranchId,
        'destination',
      );
      await requireActiveParcelCategories(
        client,
        request.shipment.parcels.map((parcel) => parcel.categoryId),
      );

      const requesterContactId = await resolveContact(
        client,
        request.shipment.requester,
      );
      const senderContactId = await resolveContact(
        client,
        request.shipment.sender,
      );
      const receiverContactId = await resolveContact(
        client,
        request.shipment.receiver,
      );

      const trackingNumber = await nextTrackingNumber(client);
      const statusResult = await client.query<StatusRow>(
        "SELECT id FROM shipment_statuses WHERE code = 'NEW'",
      );
      const status = statusResult.rows[0];

      if (status === undefined) {
        throw new AppError({
          code: ErrorCode.initialShipmentStatusMissing,
          message: 'The initial shipment status is not configured.',
          statusCode: 500,
        });
      }

      await client.query(
        `
          INSERT INTO shipments (
            id,
            tracking_number,
            source,
            origin_branch_id,
            destination_branch_id,
            responsible_branch_id,
            current_status_id,
            requested_pickup_method,
            requested_delivery_method,
            customer_note,
            created_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $4, $6, $7, $8, $9, $10)
        `,
        [
          request.shipment.id,
          trackingNumber,
          request.shipment.source,
          request.shipment.originBranchId,
          request.shipment.destinationBranchId,
          status.id,
          request.shipment.requestedPickupMethod,
          request.shipment.requestedDeliveryMethod,
          request.shipment.customerNote ?? null,
          request.actor.id,
        ],
      );

      await insertParty(
        client,
        request.shipment.id,
        requesterContactId,
        'requester',
        request.shipment.requester,
      );
      await insertParty(
        client,
        request.shipment.id,
        senderContactId,
        'sender',
        request.shipment.sender,
      );
      await insertParty(
        client,
        request.shipment.id,
        receiverContactId,
        'receiver',
        request.shipment.receiver,
      );

      for (const parcel of request.shipment.parcels) {
        await client.query(
          `
            INSERT INTO parcels (
              id,
              shipment_id,
              sequence_number,
              category_id,
              customer_description,
              estimated_weight_grams,
              estimated_length_cm,
              estimated_width_cm,
              estimated_height_cm,
              is_fragile,
              status
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'expected')
          `,
          [
            parcel.id,
            request.shipment.id,
            parcel.sequenceNumber,
            parcel.categoryId,
            parcel.description,
            parcel.estimatedWeightGrams ?? null,
            parcel.estimatedLengthCm ?? null,
            parcel.estimatedWidthCm ?? null,
            parcel.estimatedHeightCm ?? null,
            parcel.isFragile,
          ],
        );
      }

      await client.query(
        `
          INSERT INTO shipment_status_history (
            id,
            shipment_id,
            status_id,
            changed_by_user_id,
            note
          )
          VALUES ($1, $2, $3, $4, $5)
        `,
        [
          randomUUID(),
          request.shipment.id,
          status.id,
          request.actor.id,
          'Shipment request created.',
        ],
      );

      await client.query(
        `
          INSERT INTO follow_up_tasks (
            id,
            shipment_id,
            type,
            status,
            priority,
            assigned_branch_id,
            created_by_user_id,
            note
          )
          VALUES (
            $1,
            $2,
            'review_new_request',
            'pending',
            'normal',
            $3,
            $4,
            $5
          )
        `,
        [
          randomUUID(),
          request.shipment.id,
          request.shipment.originBranchId,
          request.actor.id,
          'Review the new shipment request and prepare the preliminary quote.',
        ],
      );

      await client.query(
        `
          INSERT INTO audit_logs (
            id,
            actor_user_id,
            action,
            entity_type,
            entity_id,
            request_id,
            metadata
          )
          VALUES ($1, $2, 'create', 'shipment', $3, $4, $5::jsonb)
        `,
        [
          randomUUID(),
          request.actor.id,
          request.shipment.id,
          request.requestId,
          JSON.stringify({
            source: request.shipment.source,
            originBranchId: request.shipment.originBranchId,
            destinationBranchId: request.shipment.destinationBranchId,
          }),
        ],
      );

      const result: CreateShipmentResult = {
        shipmentId: request.shipment.id,
        trackingNumber,
        status: 'NEW',
      };

      await client.query(
        `
          UPDATE idempotency_keys
          SET
            status = 'completed',
            response_status = 201,
            response_body = $1::jsonb,
            completed_at = now()
          WHERE scope = $2 AND idempotency_key = $3
        `,
        [
          JSON.stringify(result),
          `create-shipment:${request.actor.id}`,
          request.idempotencyKey,
        ],
      );

      await client.query('COMMIT');
      transactionOpen = false;
      return result;
    } catch (error) {
      if (transactionOpen) {
        await client.query('ROLLBACK');
      }
      throw error;
    } finally {
      client.release();
    }
  }
}
