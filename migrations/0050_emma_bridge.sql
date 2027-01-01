-- Emma bridge: async queue so Teddy can ask Emma (separate Muse agent)
-- from inside Marc admin chat. See docs/ops/EMMA_BRIDGE_DESIGN.md.
-- Numbering: 0047/0048 are claimed by PR #4, 0049 credentials on main,
-- so this is 0050. On this main-based tree the migration file count goes
-- 47 -> 48, after PR #4 merges the merged count must reconcile to 50.

CREATE TABLE IF NOT EXISTS emma_bridge_requests (
  id UUID PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES marc_conversations(id) ON DELETE CASCADE,
  requested_by TEXT NOT NULL,
  prompt TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'report' CHECK (scope IN ('report', 'act')),
  context_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'claimed', 'done', 'failed', 'expired', 'cancelled')),
  idempotency_key TEXT NOT NULL UNIQUE,
  claim_token_hash TEXT,
  claimed_at TIMESTAMPTZ,
  claim_expires_at TIMESTAMPTZ,
  result_text TEXT,
  result_message_id UUID,
  error_text TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emma_bridge_pending
  ON emma_bridge_requests (status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_emma_bridge_conversation
  ON emma_bridge_requests (conversation_id, created_at DESC);

-- Emma attribution: replies land in the same conversation, distinguishable
-- from Marc in storage and UI. Drop+add keeps this idempotent when the
-- embedded statements re-run in dev ensureSchema.
ALTER TABLE marc_messages DROP CONSTRAINT IF EXISTS marc_messages_role_check;
ALTER TABLE marc_messages ADD CONSTRAINT marc_messages_role_check
  CHECK (role IN ('user', 'marc', 'system', 'emma'));
ALTER TABLE marc_messages DROP CONSTRAINT IF EXISTS marc_messages_source_check;
ALTER TABLE marc_messages ADD CONSTRAINT marc_messages_source_check
  CHECK (source IN ('slack', 'admin', 'emma-bridge'));
