-- Hot-path indexes (optimisation pass 2026-12-29). Idempotent.
-- Outreach selection NOT EXISTS checks by lead + status, and follow-up
-- bump lookup by response_notes equality.
CREATE INDEX IF NOT EXISTS idx_growth_outreach_items_lead_status
  ON growth_outreach_items (lead_id, status);
CREATE INDEX IF NOT EXISTS idx_growth_outreach_items_response_notes
  ON growth_outreach_items (response_notes)
  WHERE response_notes IS NOT NULL;
-- Outreach lead selection: pipeline_status filter + score/created ordering.
CREATE INDEX IF NOT EXISTS idx_growth_leads_status_score
  ON growth_leads (pipeline_status, composite_score DESC, created_at DESC);
-- CRM opportunity lists: fit_score filter + score/updated ordering.
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_fit_updated
  ON crm_opportunities (fit_score DESC, updated_at DESC);
