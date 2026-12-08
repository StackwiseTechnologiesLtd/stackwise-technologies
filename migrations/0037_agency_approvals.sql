CREATE TABLE IF NOT EXISTS agency_approvals (
  id UUID PRIMARY KEY,
  kind VARCHAR(48) NOT NULL,
  resource_key TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  status VARCHAR(24) NOT NULL DEFAULT 'pending',
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  channels TEXT NOT NULL DEFAULT '',
  decided_via VARCHAR(24),
  result_note TEXT,
  error_message TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agency_approvals_pending
  ON agency_approvals (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_agency_approvals_resource
  ON agency_approvals (kind, resource_key, created_at DESC);
