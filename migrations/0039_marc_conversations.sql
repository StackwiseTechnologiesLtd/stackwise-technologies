-- Marc operator conversations (Slack DMs + admin) and Slack delivery dedupe.

CREATE TABLE IF NOT EXISTS marc_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT 'Marc',
  slack_channel_id TEXT UNIQUE,
  slack_thread_ts TEXT,
  admin_owner_email TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_marc_conversations_last_message
  ON marc_conversations (last_message_at DESC);

CREATE TABLE IF NOT EXISTS marc_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES marc_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'marc', 'system')),
  source TEXT NOT NULL CHECK (source IN ('slack', 'admin')),
  body TEXT NOT NULL,
  slack_channel_id TEXT,
  slack_message_ts TEXT,
  slack_client_msg_id TEXT,
  admin_email TEXT,
  trace_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marc_messages_slack_ts
  ON marc_messages (slack_channel_id, slack_message_ts)
  WHERE slack_message_ts IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_marc_messages_slack_client
  ON marc_messages (slack_client_msg_id)
  WHERE slack_client_msg_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_marc_messages_conversation
  ON marc_messages (conversation_id, created_at ASC);

CREATE TABLE IF NOT EXISTS marc_slack_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dedupe_key TEXT NOT NULL UNIQUE,
  delivery_kind TEXT NOT NULL,
  day_key TEXT,
  slack_channel_id TEXT,
  slack_message_ts TEXT,
  body_preview TEXT,
  conversation_id UUID REFERENCES marc_conversations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_marc_slack_deliveries_kind_day
  ON marc_slack_deliveries (delivery_kind, day_key);