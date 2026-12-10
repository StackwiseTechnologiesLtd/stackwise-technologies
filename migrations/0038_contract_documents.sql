-- Extra files shown on an agreement, beside the statement of work itself.
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS documents JSONB NOT NULL DEFAULT '[]'::jsonb;
