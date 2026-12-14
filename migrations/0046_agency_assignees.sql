ALTER TABLE crm_opportunities
  ADD COLUMN IF NOT EXISTS assignee_email VARCHAR(320);

CREATE INDEX IF NOT EXISTS idx_crm_opportunities_assignee
  ON crm_opportunities (assignee_email, updated_at DESC);

ALTER TABLE agency_projects
  ADD COLUMN IF NOT EXISTS assignee_email VARCHAR(320);

CREATE INDEX IF NOT EXISTS idx_agency_projects_assignee
  ON agency_projects (assignee_email, updated_at DESC);

ALTER TABLE crm_activities
  ADD COLUMN IF NOT EXISTS actor_email VARCHAR(320);