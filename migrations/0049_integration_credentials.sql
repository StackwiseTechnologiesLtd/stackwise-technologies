-- Integration credentials store: third-party auth (API keys, OAuth tokens,
-- session cookies) encrypted in Neon instead of accumulating as env vars.
-- Payloads are AES-GCM ciphertext (app secret), same scheme as
-- growth_platform_credentials. See docs/ops/MARC_INTEGRATION_GUIDE.md.
CREATE TABLE IF NOT EXISTS integration_credentials (
  id UUID PRIMARY KEY,
  provider TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('api_key', 'oauth', 'session_cookie', 'basic', 'custom')),
  label TEXT NOT NULL DEFAULT 'default',
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ,
  refresh_expires_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked', 'error')),
  last_used_at TIMESTAMPTZ,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_integration_credentials_lookup
  ON integration_credentials (provider, kind, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_integration_credentials_active_label
  ON integration_credentials (provider, kind, label)
  WHERE status = 'active';
