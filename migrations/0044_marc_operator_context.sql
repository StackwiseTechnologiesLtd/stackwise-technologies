-- Operator priorities Marc injects into chat (Boardy-style “knows what you're working on”).

CREATE TABLE IF NOT EXISTS marc_operator_context (
  id TEXT PRIMARY KEY DEFAULT 'default',
  focus TEXT,
  tone_notes TEXT,
  never_say TEXT,
  notes TEXT,
  onboarding_complete BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

INSERT INTO marc_operator_context (id, onboarding_complete)
VALUES ('default', false)
ON CONFLICT (id) DO NOTHING;