/** Idempotent DDL for digest prefs (dev bootstrap + prod if migrate not run yet). */
export const DIGEST_PREFS_SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS content_calendar_digest_prefs (
  email TEXT PRIMARY KEY,
  daily_digest_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  include_linkedin BOOLEAN NOT NULL DEFAULT TRUE,
  include_x BOOLEAN NOT NULL DEFAULT TRUE,
  include_trending_x BOOLEAN NOT NULL DEFAULT TRUE,
  look_ahead_days SMALLINT NOT NULL DEFAULT 7,
  last_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
  `CREATE INDEX IF NOT EXISTS idx_content_calendar_digest_prefs_enabled
  ON content_calendar_digest_prefs (daily_digest_enabled)
  WHERE daily_digest_enabled = TRUE`,
  `ALTER TABLE content_calendar_digest_prefs
  ADD COLUMN IF NOT EXISTS include_expired_recycle BOOLEAN NOT NULL DEFAULT TRUE`,
  `ALTER TABLE content_calendar_digest_prefs
  ADD COLUMN IF NOT EXISTS expired_lookback_days SMALLINT NOT NULL DEFAULT 60`,
];