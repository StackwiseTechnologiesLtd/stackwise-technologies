-- LinkedIn DMs + notifications synced via Growth Connect (Playwright, operator machine).

CREATE TABLE IF NOT EXISTS growth_linkedin_sync_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_kind VARCHAR(24) NOT NULL,
  external_key TEXT NOT NULL UNIQUE,
  sender_label TEXT,
  title TEXT,
  preview TEXT,
  thread_url TEXT,
  occurred_at TIMESTAMPTZ,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw_json JSONB NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS growth_linkedin_sync_items_kind_synced
  ON growth_linkedin_sync_items (item_kind, synced_at DESC);

CREATE TABLE IF NOT EXISTS growth_linkedin_reply_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES growth_linkedin_sync_items(id) ON DELETE CASCADE,
  body_text TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'pending_review',
  revision_notes TEXT,
  approval_id UUID REFERENCES agency_approvals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS growth_linkedin_reply_drafts_status
  ON growth_linkedin_reply_drafts (status, updated_at DESC);