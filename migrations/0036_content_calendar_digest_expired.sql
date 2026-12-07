ALTER TABLE content_calendar_digest_prefs
  ADD COLUMN IF NOT EXISTS include_expired_recycle BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE content_calendar_digest_prefs
  ADD COLUMN IF NOT EXISTS expired_lookback_days SMALLINT NOT NULL DEFAULT 60
  CHECK (expired_lookback_days >= 7 AND expired_lookback_days <= 365);