-- Per-recipient daily content calendar digest (email) preferences.

CREATE TABLE IF NOT EXISTS content_calendar_digest_prefs (
  email TEXT PRIMARY KEY,
  daily_digest_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  include_linkedin BOOLEAN NOT NULL DEFAULT TRUE,
  include_x BOOLEAN NOT NULL DEFAULT TRUE,
  include_trending_x BOOLEAN NOT NULL DEFAULT TRUE,
  look_ahead_days SMALLINT NOT NULL DEFAULT 7 CHECK (look_ahead_days >= 1 AND look_ahead_days <= 30),
  last_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_calendar_digest_prefs_enabled
  ON content_calendar_digest_prefs (daily_digest_enabled)
  WHERE daily_digest_enabled = TRUE;