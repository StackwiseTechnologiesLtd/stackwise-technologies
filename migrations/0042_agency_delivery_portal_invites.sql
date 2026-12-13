-- Client delivery portal: magic-link invites per project (Phase D lite).

CREATE TABLE IF NOT EXISTS agency_delivery_portal_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES agency_projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, email)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_agency_delivery_portal_token
  ON agency_delivery_portal_invites (token_hash)
  WHERE revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_agency_delivery_portal_project
  ON agency_delivery_portal_invites (project_id, created_at DESC);