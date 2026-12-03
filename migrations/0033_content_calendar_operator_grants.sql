CREATE TABLE IF NOT EXISTS content_calendar_operator_grants (
  id UUID PRIMARY KEY,
  email VARCHAR(320) NOT NULL UNIQUE,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by VARCHAR(320)
);