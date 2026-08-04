import { describe, expect, it } from 'vitest';

import { createTestApp } from '../helpers/app.js';

const actorUserId = '00000000-0000-4000-8000-000000000100';
const actorContactId = '00000000-0000-4000-8000-000000000101';
const originBranchId = '00000000-0000-4000-8000-000000000010';
const destinationBranchId = '00000000-0000-4000-8000-000000000020';
const categoryId = '00000000-0000-4000-8000-000000000030';

interface CreateShipmentResponse {
  ok: true;
  data: {
    shipmentId: string;
    trackingNumber: string;
    status: 'NEW';
  };
}

const requestBody = {
  source: 'whatsapp',
  originBranchId,
  destinationBranchId,
  requestedPickupMethod: 'customer_to_branch',
  requestedDeliveryMethod: 'receiver_from_branch',
  requester: {
    fullName: 'Ahmed Mohamed',
    phone: '+201000000000',
    preferredLanguage: 'ar',
  },
  sender: {
    fullName: 'Ahmed Mohamed',
    phone: '+201000000000',
    preferredLanguage: 'ar',
    countryCode: 'EG',
    cityName: 'Giza',
    addressText: 'Al Haram',
  },
  receiver: {
    fullName: 'Ivan Petrov',
    phone: '+79990000000',
    preferredLanguage: 'ru',
    countryCode: 'RU',
    cityName: 'Moscow',
    addressText: 'Moscow',
  },
  parcels: [
    {
      categoryId,
      description: 'Personal clothes',
      estimatedWeightGrams: 5_000,
      isFragile: false,
    },
  ],
  customerNote: 'Contact the customer through WhatsApp.',
};

async function seedReferenceData(
  app: Awaited<ReturnType<typeof createTestApp>>,
): Promise<void> {
  await app.db.query(`
    TRUNCATE TABLE
      idempotency_keys,
      audit_logs,
      follow_up_tasks,
      shipment_status_history,
      parcels,
      shipment_parties,
      shipments,
      users,
      contacts,
      parcel_categories,
      branches
    CASCADE
  `);
  await app.db.query(
    "ALTER SEQUENCE shipment_tracking_number_seq RESTART WITH 1",
  );

  await app.db.query(
    `
      INSERT INTO contacts (id, full_name, phone, normalized_phone)
      VALUES ($1, 'Office Actor', '+201111111111', '+201111111111')
    `,
    [actorContactId],
  );
  await app.db.query(
    `
      INSERT INTO users (id, contact_id, status)
      VALUES ($1, $2, 'active')
    `,
    [actorUserId, actorContactId],
  );
  await app.db.query(
    `
      INSERT INTO branches (
        id,
        code,
        name_ar,
        country_code,
        city_name,
        address_text,
        timezone,
        is_active
      )
      VALUES
        ($1, 'CAIRO_HARAM', 'فرع الهرم', 'EG', 'Giza', 'Al Haram', 'Africa/Cairo', true),
        ($2, 'MOSCOW_MAIN', 'فرع موسكو', 'RU', 'Moscow', 'Moscow', 'Europe/Moscow', true)
    `,
    [originBranchId, destinationBranchId],
  );
  await app.db.query(
    `
      INSERT INTO parcel_categories (id, code, name_ar, is_active)
      VALUES ($1, 'CLOTHES', 'ملابس', true)
    `,
    [categoryId],
  );
}

function actorHeaders(idempotencyKey: string) {
  return {
    'content-type': 'application/json',
    'idempotency-key': idempotencyKey,
    'x-dev-user-id': actorUserId,
    'x-dev-user-roles': 'office_employee',
    'x-dev-user-branch-ids': originBranchId,
  };
}

describe('POST /api/v1/shipments', () => {
  it('creates the complete shipment request transaction', async () => {
    const app = await createTestApp();
    await seedReferenceData(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/shipments',
      headers: actorHeaders('create-shipment-e2e-1'),
      payload: requestBody,
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<CreateShipmentResponse>();
    expect(body.data.status).toBe('NEW');
    expect(body.data.trackingNumber).toMatch(/^CGZ-\d{4}-000001$/);

    const counts = await app.db.query<{
      shipments: string;
      parties: string;
      parcels: string;
      history: string;
      tasks: string;
      audits: string;
    }>(`
      SELECT
        (SELECT count(*) FROM shipments)::text AS shipments,
        (SELECT count(*) FROM shipment_parties)::text AS parties,
        (SELECT count(*) FROM parcels)::text AS parcels,
        (SELECT count(*) FROM shipment_status_history)::text AS history,
        (SELECT count(*) FROM follow_up_tasks)::text AS tasks,
        (SELECT count(*) FROM audit_logs)::text AS audits
    `);

    expect(counts.rows[0]).toEqual({
      shipments: '1',
      parties: '3',
      parcels: '1',
      history: '1',
      tasks: '1',
      audits: '1',
    });
  });

  it('returns the original result for the same idempotency key and body', async () => {
    const app = await createTestApp();
    await seedReferenceData(app);
    const headers = actorHeaders('create-shipment-e2e-2');

    const first = await app.inject({
      method: 'POST',
      url: '/api/v1/shipments',
      headers,
      payload: requestBody,
    });
    const second = await app.inject({
      method: 'POST',
      url: '/api/v1/shipments',
      headers,
      payload: requestBody,
    });

    expect(first.statusCode).toBe(201);
    expect(second.statusCode).toBe(201);
    expect(second.json<CreateShipmentResponse>()).toEqual(
      first.json<CreateShipmentResponse>(),
    );

    const count = await app.db.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM shipments',
    );
    expect(count.rows[0]?.count).toBe('1');
  });

  it('rejects the same idempotency key with different data', async () => {
    const app = await createTestApp();
    await seedReferenceData(app);
    const headers = actorHeaders('create-shipment-e2e-3');

    await app.inject({
      method: 'POST',
      url: '/api/v1/shipments',
      headers,
      payload: requestBody,
    });
    const conflict = await app.inject({
      method: 'POST',
      url: '/api/v1/shipments',
      headers,
      payload: {
        ...requestBody,
        customerNote: 'Different request data.',
      },
    });

    expect(conflict.statusCode).toBe(409);
    expect(conflict.json()).toMatchObject({
      ok: false,
      error: { code: 'IDEMPOTENCY_KEY_CONFLICT' },
    });
  });

  it('requires an authenticated office employee or administrator', async () => {
    const app = await createTestApp();

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/shipments',
      headers: {
        'content-type': 'application/json',
        'idempotency-key': 'create-shipment-e2e-4',
      },
      payload: requestBody,
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({
      ok: false,
      error: { code: 'UNAUTHENTICATED' },
    });
  });
});
