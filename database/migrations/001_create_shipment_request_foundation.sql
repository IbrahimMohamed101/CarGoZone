CREATE SEQUENCE IF NOT EXISTS shipment_tracking_number_seq START WITH 1;

CREATE TABLE contacts (
  id uuid PRIMARY KEY,
  full_name varchar(200) NOT NULL,
  phone varchar(40),
  normalized_phone varchar(40) UNIQUE,
  email varchar(255) UNIQUE,
  preferred_language varchar(10) NOT NULL DEFAULT 'ar',
  is_blocked boolean NOT NULL DEFAULT false,
  internal_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY,
  contact_id uuid NOT NULL UNIQUE REFERENCES contacts(id),
  password_hash varchar(255),
  status varchar(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'disabled')),
  phone_verified_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE branches (
  id uuid PRIMARY KEY,
  code varchar(40) NOT NULL UNIQUE,
  name_ar varchar(160) NOT NULL,
  name_en varchar(160),
  name_ru varchar(160),
  country_code varchar(2) NOT NULL,
  city_name varchar(120) NOT NULL,
  address_text text NOT NULL,
  phone varchar(40),
  timezone varchar(80) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE shipment_statuses (
  id uuid PRIMARY KEY,
  code varchar(80) NOT NULL UNIQUE,
  phase varchar(80) NOT NULL,
  name_ar varchar(160) NOT NULL,
  name_en varchar(160),
  name_ru varchar(160),
  is_terminal boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE parcel_categories (
  id uuid PRIMARY KEY,
  code varchar(80) NOT NULL UNIQUE,
  name_ar varchar(160) NOT NULL,
  name_en varchar(160),
  name_ru varchar(160),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE shipments (
  id uuid PRIMARY KEY,
  tracking_number varchar(80) NOT NULL UNIQUE,
  source varchar(30) NOT NULL
    CHECK (source IN ('whatsapp', 'phone', 'walk_in', 'employee')),
  origin_branch_id uuid NOT NULL REFERENCES branches(id),
  destination_branch_id uuid NOT NULL REFERENCES branches(id),
  responsible_branch_id uuid NOT NULL REFERENCES branches(id),
  current_status_id uuid NOT NULL REFERENCES shipment_statuses(id),
  requested_pickup_method varchar(40) NOT NULL
    CHECK (
      requested_pickup_method IN (
        'customer_to_branch',
        'courier_from_customer',
        'not_decided'
      )
    ),
  requested_delivery_method varchar(40) NOT NULL
    CHECK (
      requested_delivery_method IN (
        'receiver_from_branch',
        'company_courier',
        'external_partner',
        'not_decided'
      )
    ),
  customer_note text,
  created_by_user_id uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX shipments_origin_branch_idx ON shipments(origin_branch_id);
CREATE INDEX shipments_destination_branch_idx ON shipments(destination_branch_id);
CREATE INDEX shipments_responsible_branch_idx ON shipments(responsible_branch_id);
CREATE INDEX shipments_current_status_idx ON shipments(current_status_id);

CREATE TABLE shipment_parties (
  id uuid PRIMARY KEY,
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  contact_id uuid REFERENCES contacts(id),
  role varchar(20) NOT NULL
    CHECK (role IN ('requester', 'sender', 'receiver', 'payer')),
  full_name_snapshot varchar(200) NOT NULL,
  phone_snapshot varchar(40),
  normalized_phone_snapshot varchar(40),
  email_snapshot varchar(255),
  country_code_snapshot varchar(2),
  city_name_snapshot varchar(120),
  area_name_snapshot varchar(120),
  address_text_snapshot text,
  address_notes_snapshot text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shipment_id, role)
);

CREATE INDEX shipment_parties_contact_idx ON shipment_parties(contact_id);

CREATE TABLE parcels (
  id uuid PRIMARY KEY,
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  sequence_number integer NOT NULL CHECK (sequence_number > 0),
  category_id uuid NOT NULL REFERENCES parcel_categories(id),
  customer_description text NOT NULL CHECK (length(trim(customer_description)) > 0),
  estimated_weight_grams integer CHECK (estimated_weight_grams > 0),
  estimated_length_cm numeric(10, 2) CHECK (estimated_length_cm > 0),
  estimated_width_cm numeric(10, 2) CHECK (estimated_width_cm > 0),
  estimated_height_cm numeric(10, 2) CHECK (estimated_height_cm > 0),
  is_fragile boolean NOT NULL DEFAULT false,
  status varchar(30) NOT NULL DEFAULT 'expected'
    CHECK (status IN ('expected', 'received', 'under_inspection', 'accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shipment_id, sequence_number)
);

CREATE INDEX parcels_category_idx ON parcels(category_id);

CREATE TABLE shipment_status_history (
  id uuid PRIMARY KEY,
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status_id uuid NOT NULL REFERENCES shipment_statuses(id),
  changed_by_user_id uuid NOT NULL REFERENCES users(id),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX shipment_status_history_shipment_idx
  ON shipment_status_history(shipment_id, created_at);

CREATE TABLE follow_up_tasks (
  id uuid PRIMARY KEY,
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  type varchar(80) NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'pending',
  priority varchar(30) NOT NULL DEFAULT 'normal',
  assigned_branch_id uuid NOT NULL REFERENCES branches(id),
  created_by_user_id uuid NOT NULL REFERENCES users(id),
  note text,
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX follow_up_tasks_shipment_idx ON follow_up_tasks(shipment_id);
CREATE INDEX follow_up_tasks_branch_status_idx
  ON follow_up_tasks(assigned_branch_id, status);

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY,
  actor_user_id uuid NOT NULL REFERENCES users(id),
  action varchar(40) NOT NULL,
  entity_type varchar(80) NOT NULL,
  entity_id uuid NOT NULL,
  request_id varchar(120),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_entity_idx
  ON audit_logs(entity_type, entity_id, created_at);
CREATE INDEX audit_logs_actor_idx ON audit_logs(actor_user_id, created_at);

CREATE TABLE idempotency_keys (
  id uuid PRIMARY KEY,
  scope varchar(255) NOT NULL,
  idempotency_key varchar(200) NOT NULL,
  request_hash char(64) NOT NULL,
  status varchar(20) NOT NULL CHECK (status IN ('processing', 'completed')),
  response_status integer,
  response_body jsonb,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (scope, idempotency_key)
);

CREATE INDEX idempotency_keys_expires_at_idx ON idempotency_keys(expires_at);

INSERT INTO shipment_statuses (
  id,
  code,
  phase,
  name_ar,
  name_en,
  name_ru,
  is_terminal,
  is_active
)
VALUES (
  '00000000-0000-4000-8000-000000000001',
  'NEW',
  'request',
  'طلب جديد',
  'New request',
  'Новая заявка',
  false,
  true
)
ON CONFLICT (code) DO NOTHING;
