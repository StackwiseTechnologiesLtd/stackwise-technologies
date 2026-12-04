CREATE TABLE IF NOT EXISTS admin_portal_scope_grants (
  email VARCHAR(320) PRIMARY KEY,
  label TEXT,
  scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
  instagram_account_id UUID REFERENCES instagram_accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by VARCHAR(320)
);

CREATE INDEX IF NOT EXISTS idx_admin_portal_scope_grants_updated
  ON admin_portal_scope_grants (updated_at DESC);