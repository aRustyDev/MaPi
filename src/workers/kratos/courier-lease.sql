-- Install explicitly in the same PostgreSQL database after Kratos migrations.
-- Owner-side metadata only; Kratos courier_messages remains authoritative.
CREATE TABLE mapi_courier_leases (
  message_id uuid PRIMARY KEY REFERENCES courier_messages(id) ON DELETE CASCADE,
  network_id uuid NOT NULL,
  token uuid NOT NULL,
  expires_at timestamptz NOT NULL
);
