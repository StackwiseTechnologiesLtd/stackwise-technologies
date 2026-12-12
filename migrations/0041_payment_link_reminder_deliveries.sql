-- One client reminder email per payment link per calendar day (agency timezone day_key).

CREATE TABLE IF NOT EXISTS payment_link_reminder_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_link_id UUID NOT NULL REFERENCES payment_links(id) ON DELETE CASCADE,
  day_key TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (payment_link_id, day_key)
);

CREATE INDEX IF NOT EXISTS idx_payment_link_reminder_day
  ON payment_link_reminder_deliveries (day_key);