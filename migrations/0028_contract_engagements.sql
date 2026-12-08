-- Agreements (must exist before agency_projects FK in 0029).
CREATE TABLE IF NOT EXISTS contract_engagements (
  id UUID PRIMARY KEY,
  slug VARCHAR(32) NOT NULL UNIQUE,
  reference VARCHAR(24) NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  document_kind VARCHAR(24) NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  company_name TEXT,
  lead_id UUID REFERENCES growth_leads(id) ON DELETE SET NULL,
  services_brief TEXT NOT NULL,
  commercial_notes TEXT,
  body_markdown TEXT NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'GENERATING',
  generation_error TEXT,
  client_feedback TEXT,
  client_feedback_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contract_engagements_status ON contract_engagements (status);
CREATE INDEX IF NOT EXISTS idx_contract_engagements_created ON contract_engagements (created_at DESC);

ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS accepted_by_name TEXT;
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS delivery_phase VARCHAR(16) NOT NULL DEFAULT 'agreement';
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS progress_headline TEXT;
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS progress_detail TEXT;
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS milestones JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE payment_links
  ADD COLUMN IF NOT EXISTS contract_engagement_id UUID REFERENCES contract_engagements(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_payment_links_contract_engagement
  ON payment_links (contract_engagement_id);