/** Embedded migrations — Workers have no filesystem access at runtime. */

function splitStatements(sql: string): string[] {
  return sql
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

const INIT_SQL = `
CREATE TABLE IF NOT EXISTS admin_otps (
  id UUID PRIMARY KEY,
  subject_hash VARCHAR(64) NOT NULL,
  otp VARCHAR(6) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_otps_subject ON admin_otps(subject_hash);

CREATE TABLE IF NOT EXISTS otp_verify_attempts (
  subject_hash VARCHAR(64) PRIMARY KEY,
  failed_count INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otp_send_throttle (
  subject_hash VARCHAR(64) PRIMARY KEY,
  last_attempt_at TIMESTAMPTZ NULL,
  last_sent_at TIMESTAMPTZ NULL
);

CREATE TABLE IF NOT EXISTS payment_links (
  id UUID PRIMARY KEY,
  slug VARCHAR(32) UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'XAF',
  amount_usd NUMERIC(12, 2) NOT NULL,
  amount_local NUMERIC(14, 2) NOT NULL,
  exchange_rate NUMERIC(16, 8) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  line_items JSONB NOT NULL,
  notes TEXT,
  kpay_payment_id TEXT,
  kpay_reference TEXT,
  gateway_url TEXT,
  invoice_number VARCHAR(32) UNIQUE NOT NULL,
  sent_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  receipt_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_links_slug ON payment_links(slug);
CREATE INDEX IF NOT EXISTS idx_payment_links_status ON payment_links(status);
CREATE INDEX IF NOT EXISTS idx_payment_links_created ON payment_links(created_at DESC);
`;

const KPAY_IS_TEST_SQL = `
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS kpay_is_test BOOLEAN;
`;

const PAYMENT_AUDIT_LOGS_SQL = `
CREATE TABLE IF NOT EXISTS payment_audit_logs (
  id UUID PRIMARY KEY,
  payment_link_id UUID NOT NULL REFERENCES payment_links(id) ON DELETE CASCADE,
  event VARCHAR(32) NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_audit_link ON payment_audit_logs(payment_link_id, created_at DESC);
`;

const PAYMENT_AUDIT_IP_GEO_SQL = `
ALTER TABLE payment_audit_logs ADD COLUMN IF NOT EXISTS ip_geo JSONB;
`;

const ALLOWED_PAYMENT_METHODS_SQL = `
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS allowed_payment_methods VARCHAR(20) NOT NULL DEFAULT 'BOTH';
`;

const MANUAL_PAYMENT_FIELDS_SQL = `
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS payment_source VARCHAR(20);
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS payment_method VARCHAR(32);
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS amount_received_usd NUMERIC(12, 2);
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS amount_received_local NUMERIC(14, 2);
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS collected_at TIMESTAMPTZ;
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS payment_reference TEXT;
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS payment_notes TEXT;
`;

const PAYSTACK_REFERENCE_SQL = `
ALTER TABLE payment_links ADD COLUMN IF NOT EXISTS paystack_reference TEXT;
CREATE INDEX IF NOT EXISTS idx_payment_links_paystack_reference ON payment_links(paystack_reference);
`;

const MAINTENANCE_SUBSCRIPTIONS_SQL = `
CREATE TABLE IF NOT EXISTS maintenance_subscriptions (
  id UUID PRIMARY KEY,
  slug VARCHAR(32) UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  amount_minor INTEGER NOT NULL,
  amount_usd NUMERIC(12, 2),
  exchange_rate NUMERIC(16, 8),
  interval VARCHAR(20) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  paystack_plan_code TEXT,
  paystack_subscription_code TEXT,
  paystack_customer_code TEXT,
  paystack_reference TEXT,
  gateway_url TEXT,
  sent_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  next_payment_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_maintenance_subscriptions_slug ON maintenance_subscriptions(slug);
CREATE INDEX IF NOT EXISTS idx_maintenance_subscriptions_status ON maintenance_subscriptions(status);
CREATE TABLE IF NOT EXISTS subscription_charge_events (
  id UUID PRIMARY KEY,
  subscription_id UUID NOT NULL REFERENCES maintenance_subscriptions(id) ON DELETE CASCADE,
  paystack_reference TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  currency VARCHAR(8) NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_charge_reference ON subscription_charge_events(paystack_reference);
`;

const GROWTH_ENGINE_SQL = `
CREATE TABLE IF NOT EXISTS growth_icp_settings (
  id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
  config JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS growth_platform_credentials (
  platform VARCHAR(16) PRIMARY KEY,
  cookie_ciphertext TEXT NOT NULL,
  cookie_iv TEXT NOT NULL,
  user_agent TEXT,
  display_label TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sync_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS growth_signals (
  id UUID PRIMARY KEY,
  platform VARCHAR(16) NOT NULL,
  source_url TEXT,
  author_name TEXT,
  author_handle TEXT,
  author_profile_url TEXT,
  role_title TEXT,
  company_name TEXT,
  body_text TEXT NOT NULL,
  context_summary TEXT,
  raw_payload JSONB,
  ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_growth_signals_ingested ON growth_signals (ingested_at DESC);

CREATE TABLE IF NOT EXISTS growth_leads (
  id UUID PRIMARY KEY,
  signal_id UUID REFERENCES growth_signals(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  role_title TEXT,
  company_name TEXT,
  profile_url TEXT,
  email TEXT,
  platform VARCHAR(16),
  icp_score SMALLINT NOT NULL DEFAULT 0,
  intent_score SMALLINT NOT NULL DEFAULT 0,
  composite_score SMALLINT NOT NULL DEFAULT 0,
  score_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  pipeline_status VARCHAR(32) NOT NULL DEFAULT 'new',
  feedback_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_growth_leads_composite ON growth_leads (composite_score DESC);
CREATE INDEX IF NOT EXISTS idx_growth_leads_status ON growth_leads (pipeline_status);

CREATE TABLE IF NOT EXISTS growth_drafts (
  id UUID PRIMARY KEY,
  lead_id UUID REFERENCES growth_leads(id) ON DELETE CASCADE,
  signal_id UUID REFERENCES growth_signals(id) ON DELETE SET NULL,
  platform VARCHAR(16) NOT NULL,
  draft_kind VARCHAR(16) NOT NULL DEFAULT 'reply',
  body_text TEXT NOT NULL,
  image_notes TEXT,
  status VARCHAR(24) NOT NULL DEFAULT 'pending_review',
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  publish_error TEXT
);

CREATE INDEX IF NOT EXISTS idx_growth_drafts_status ON growth_drafts (status);
`;

const GROWTH_SESSION_HEALTH_SQL = `
ALTER TABLE growth_platform_credentials
  ADD COLUMN IF NOT EXISTS session_status VARCHAR(24) NOT NULL DEFAULT 'unknown';
ALTER TABLE growth_platform_credentials
  ADD COLUMN IF NOT EXISTS last_health_check_at TIMESTAMPTZ;
ALTER TABLE growth_platform_credentials
  ADD COLUMN IF NOT EXISTS last_error TEXT;
ALTER TABLE growth_platform_credentials
  ADD COLUMN IF NOT EXISTS connected_account_label TEXT;
`;

const GROWTH_LEAD_PROFILE_SQL = `
ALTER TABLE growth_leads
  ADD COLUMN IF NOT EXISTS profile_summary TEXT;
`;

const GROWTH_CONNECT_BROWSER_SESSIONS_SQL = `
CREATE TABLE IF NOT EXISTS growth_connect_browser_sessions (
  id UUID PRIMARY KEY,
  platform VARCHAR(16) NOT NULL,
  puppeteer_session_id TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'login',
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_growth_connect_browser_status
  ON growth_connect_browser_sessions (status, updated_at DESC);
`;

const CONTRACT_ENGAGEMENTS_SQL = `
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
`;

const CONTRACT_ENGAGEMENTS_V2_SQL = `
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
ALTER TABLE contract_engagements
  ADD COLUMN IF NOT EXISTS documents JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE payment_links
  ADD COLUMN IF NOT EXISTS contract_engagement_id UUID REFERENCES contract_engagements(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_payment_links_contract_engagement
  ON payment_links (contract_engagement_id);
`;

const INTEGRATIONS_SQL = `
ALTER TABLE growth_signals
  ADD COLUMN IF NOT EXISTS lead_source VARCHAR(32) NOT NULL DEFAULT 'harvest';
ALTER TABLE growth_leads
  ADD COLUMN IF NOT EXISTS lead_source VARCHAR(32) NOT NULL DEFAULT 'harvest';
CREATE INDEX IF NOT EXISTS idx_growth_signals_lead_source
  ON growth_signals (lead_source, ingested_at DESC);
CREATE INDEX IF NOT EXISTS idx_growth_leads_lead_source
  ON growth_leads (lead_source, created_at DESC);
CREATE TABLE IF NOT EXISTS integration_events (
  id UUID PRIMARY KEY,
  lead_source VARCHAR(32) NOT NULL,
  event_type VARCHAR(32) NOT NULL,
  lead_id UUID REFERENCES growth_leads(id) ON DELETE SET NULL,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_integration_events_source_created
  ON integration_events (lead_source, created_at DESC);
`;

const CRM_SQL = `
CREATE TABLE IF NOT EXISTS crm_companies (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT,
  growth_lead_id UUID REFERENCES growth_leads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS crm_people (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT,
  role_title TEXT,
  linkedin_url TEXT,
  x_profile_url TEXT,
  company_id UUID REFERENCES crm_companies(id) ON DELETE SET NULL,
  growth_lead_id UUID UNIQUE REFERENCES growth_leads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS crm_opportunities (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  stage VARCHAR(32) NOT NULL DEFAULT 'new',
  amount_cents INTEGER,
  fit_score INTEGER NOT NULL DEFAULT 0,
  source_post_url TEXT,
  platform VARCHAR(16),
  lead_source VARCHAR(32),
  person_id UUID NOT NULL REFERENCES crm_people(id) ON DELETE CASCADE,
  company_id UUID REFERENCES crm_companies(id) ON DELETE SET NULL,
  growth_lead_id UUID UNIQUE REFERENCES growth_leads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS crm_activities (
  id UUID PRIMARY KEY,
  opportunity_id UUID NOT NULL REFERENCES crm_opportunities(id) ON DELETE CASCADE,
  activity_type VARCHAR(32) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_stage
  ON crm_opportunities (stage, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_activities_opportunity
  ON crm_activities (opportunity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_people_growth_lead
  ON crm_people (growth_lead_id);
`;

const GROWTH_SIGNAL_POSTED_AT_SQL = `
ALTER TABLE growth_signals
  ADD COLUMN IF NOT EXISTS posted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_growth_signals_posted
  ON growth_signals (posted_at DESC NULLS LAST);
`;

const BRAND_GUIDELINES_SQL = `
CREATE TABLE IF NOT EXISTS brand_guidelines (
  slug VARCHAR(64) PRIMARY KEY,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  config JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_brand_guidelines_published
  ON brand_guidelines (published, slug);
CREATE TABLE IF NOT EXISTS brand_guideline_assets (
  brand_slug VARCHAR(64) NOT NULL REFERENCES brand_guidelines (slug) ON DELETE CASCADE,
  asset_path TEXT NOT NULL,
  content_type VARCHAR(128) NOT NULL,
  data BYTEA,
  external_url TEXT,
  r2_key TEXT,
  byte_size INTEGER NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (brand_slug, asset_path)
);
CREATE INDEX IF NOT EXISTS idx_brand_guideline_assets_slug
  ON brand_guideline_assets (brand_slug);
`;

const BRAND_PORTAL_SQL = `
CREATE TABLE IF NOT EXISTS brand_portal_members (
  id UUID PRIMARY KEY,
  brand_slug VARCHAR(64) NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NULL,
  auth_method VARCHAR(16) NOT NULL DEFAULT 'password',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (brand_slug, email)
);
CREATE INDEX IF NOT EXISTS idx_brand_portal_members_slug
  ON brand_portal_members (brand_slug, active);
`;

const GROWTH_OUTREACH_SQL = `
CREATE TABLE IF NOT EXISTS growth_outreach_runs (
  id UUID PRIMARY KEY,
  status VARCHAR(24) NOT NULL DEFAULT 'running',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  totals JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS growth_outreach_items (
  id UUID PRIMARY KEY,
  run_id UUID NOT NULL REFERENCES growth_outreach_runs(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES growth_leads(id) ON DELETE SET NULL,
  recipient_name TEXT,
  recipient_email TEXT,
  company_name TEXT,
  profile_url TEXT,
  subject_line TEXT NOT NULL,
  body_text TEXT NOT NULL,
  status VARCHAR(32) NOT NULL,
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  used_ai BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_growth_outreach_items_run
  ON growth_outreach_items (run_id, created_at);
CREATE INDEX IF NOT EXISTS idx_growth_outreach_runs_started
  ON growth_outreach_runs (started_at DESC);
`;

const GROWTH_OUTREACH_RESPONSE_SQL = `
ALTER TABLE growth_outreach_items
  ADD COLUMN IF NOT EXISTS response_status VARCHAR(24) NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS response_marked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS response_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_growth_outreach_items_response
  ON growth_outreach_items (response_status, sent_at DESC)
  WHERE status = 'sent';
`;

const INSTAGRAM_SQL = `
CREATE TABLE IF NOT EXISTS instagram_meta_apps (
  id UUID PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  label TEXT NOT NULL,
  meta_app_id VARCHAR(32) NOT NULL,
  app_secret_ciphertext TEXT NOT NULL,
  app_secret_iv TEXT NOT NULL,
  webhook_verify_token VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS instagram_accounts (
  id UUID PRIMARY KEY,
  meta_app_id UUID NOT NULL REFERENCES instagram_meta_apps(id) ON DELETE CASCADE,
  ig_user_id VARCHAR(64) NOT NULL,
  username TEXT,
  access_token_ciphertext TEXT,
  access_token_iv TEXT,
  token_expires_at TIMESTAMPTZ,
  status VARCHAR(24) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (meta_app_id, ig_user_id)
);
CREATE INDEX IF NOT EXISTS idx_instagram_accounts_ig_user
  ON instagram_accounts (ig_user_id);
CREATE TABLE IF NOT EXISTS instagram_campaigns (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES instagram_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  media_id VARCHAR(64) NOT NULL,
  keyword VARCHAR(64) NOT NULL,
  private_reply_template TEXT NOT NULL,
  public_reply_template TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_instagram_campaigns_account_media
  ON instagram_campaigns (account_id, media_id)
  WHERE active = TRUE;
CREATE TABLE IF NOT EXISTS instagram_deliveries (
  id UUID PRIMARY KEY,
  campaign_id UUID REFERENCES instagram_campaigns(id) ON DELETE SET NULL,
  account_id UUID NOT NULL REFERENCES instagram_accounts(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL,
  skip_reason VARCHAR(64),
  trigger_type VARCHAR(24) NOT NULL DEFAULT 'comment',
  trigger_external_id TEXT NOT NULL,
  recipient_igsid VARCHAR(64),
  recipient_username TEXT,
  trigger_text TEXT,
  private_reply_preview TEXT,
  meta_message_id TEXT,
  error_detail TEXT,
  queued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_instagram_deliveries_trigger_external
  ON instagram_deliveries (trigger_external_id);
CREATE INDEX IF NOT EXISTS idx_instagram_deliveries_status_created
  ON instagram_deliveries (status, created_at DESC);
CREATE TABLE IF NOT EXISTS instagram_webhook_receipts (
  id UUID PRIMARY KEY,
  meta_app_id UUID REFERENCES instagram_meta_apps(id) ON DELETE SET NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_instagram_webhook_receipts_received
  ON instagram_webhook_receipts (received_at DESC);
`;

const INSTAGRAM_PHASE62_SQL = `
ALTER TABLE instagram_campaigns
  ADD COLUMN IF NOT EXISTS trigger_type VARCHAR(24) NOT NULL DEFAULT 'comment',
  ADD COLUMN IF NOT EXISTS button_label_1 TEXT,
  ADD COLUMN IF NOT EXISTS button_url_1 TEXT,
  ADD COLUMN IF NOT EXISTS button_label_2 TEXT,
  ADD COLUMN IF NOT EXISTS button_url_2 TEXT;
ALTER TABLE instagram_campaigns
  ALTER COLUMN media_id DROP NOT NULL;
CREATE TABLE IF NOT EXISTS instagram_tracked_links (
  token VARCHAR(48) PRIMARY KEY,
  delivery_id UUID NOT NULL REFERENCES instagram_deliveries(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES instagram_campaigns(id) ON DELETE SET NULL,
  label TEXT,
  target_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_instagram_tracked_links_delivery
  ON instagram_tracked_links (delivery_id);
CREATE TABLE IF NOT EXISTS instagram_link_clicks (
  id UUID PRIMARY KEY,
  link_token VARCHAR(48) NOT NULL REFERENCES instagram_tracked_links(token) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_instagram_link_clicks_token
  ON instagram_link_clicks (link_token, clicked_at DESC);
`;

const INSTAGRAM_FACEBOOK_SECRET_SQL = `
ALTER TABLE instagram_meta_apps
  ADD COLUMN IF NOT EXISTS facebook_app_secret_ciphertext TEXT,
  ADD COLUMN IF NOT EXISTS facebook_app_secret_iv TEXT;
`;

const INSTAGRAM_ACCOUNT_WEBHOOKS_SQL = `
ALTER TABLE instagram_accounts
  ADD COLUMN IF NOT EXISTS webhook_subscribed BOOLEAN NOT NULL DEFAULT false;
`;

const CONTENT_CALENDAR_OPERATOR_GRANTS_SQL = `
CREATE TABLE IF NOT EXISTS content_calendar_operator_grants (
  id UUID PRIMARY KEY,
  email VARCHAR(320) NOT NULL UNIQUE,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by VARCHAR(320)
);
`;

const ADMIN_PORTAL_SCOPE_GRANTS_SQL = `
CREATE TABLE IF NOT EXISTS admin_portal_scope_grants (
  email VARCHAR(320) PRIMARY KEY,
  label TEXT,
  scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
  instagram_account_id UUID REFERENCES instagram_accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by VARCHAR(320)
);
CREATE INDEX IF NOT EXISTS idx_admin_portal_scope_grants_updated
  ON admin_portal_scope_grants (updated_at DESC);
ALTER TABLE admin_portal_scope_grants
  ADD COLUMN IF NOT EXISTS avatar_gender VARCHAR(16);
`;

const INSTAGRAM_OPERATOR_GRANTS_SQL = `
CREATE TABLE IF NOT EXISTS instagram_operator_grants (
  id UUID PRIMARY KEY,
  email VARCHAR(320) NOT NULL UNIQUE,
  label TEXT,
  instagram_account_id UUID REFERENCES instagram_accounts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by VARCHAR(320)
);
CREATE INDEX IF NOT EXISTS idx_instagram_operator_grants_account
  ON instagram_operator_grants (instagram_account_id);
`;

const INSTAGRAM_DELIVERY_RECIPIENT_DEDUPE_SQL = `
CREATE INDEX IF NOT EXISTS idx_instagram_deliveries_campaign_recipient_sent
  ON instagram_deliveries (campaign_id, recipient_igsid)
  WHERE status = 'sent' AND campaign_id IS NOT NULL AND recipient_igsid IS NOT NULL;
`;

const INSTAGRAM_DELIVERY_TRIGGER_ID_SQL = `
ALTER TABLE instagram_deliveries
  ALTER COLUMN trigger_external_id TYPE TEXT;
`;

const INSTAGRAM_PROFILE_SYNCED_AT_SQL = `
ALTER TABLE instagram_accounts
  ADD COLUMN IF NOT EXISTS profile_synced_at TIMESTAMPTZ;
`;

const AGENCY_ASSIGNEES_SQL = `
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
`;

const INSTAGRAM_INBOX_SQL = `
CREATE TABLE IF NOT EXISTS instagram_conversations (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES instagram_accounts(id) ON DELETE CASCADE,
  participant_igsid VARCHAR(64) NOT NULL,
  participant_username TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_message_preview TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (account_id, participant_igsid)
);
CREATE INDEX IF NOT EXISTS idx_instagram_conversations_account_updated
  ON instagram_conversations (account_id, last_message_at DESC);
CREATE TABLE IF NOT EXISTS instagram_messages (
  id UUID PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES instagram_conversations(id) ON DELETE CASCADE,
  direction VARCHAR(8) NOT NULL,
  external_message_id TEXT,
  body_text TEXT,
  delivery_id UUID REFERENCES instagram_deliveries(id) ON DELETE SET NULL,
  send_status VARCHAR(24),
  error_detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_instagram_messages_conversation
  ON instagram_messages (conversation_id, created_at ASC);
`;

const AGENCY_PROJECTS_SQL = `
CREATE TABLE IF NOT EXISTS agency_projects (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  client_name TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'active',
  crm_opportunity_id UUID UNIQUE REFERENCES crm_opportunities(id) ON DELETE SET NULL,
  contract_engagement_id UUID REFERENCES contract_engagements(id) ON DELETE SET NULL,
  payment_link_id UUID REFERENCES payment_links(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agency_projects_status
  ON agency_projects (status, updated_at DESC);
CREATE TABLE IF NOT EXISTS agency_project_milestones (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES agency_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agency_project_milestones_project
  ON agency_project_milestones (project_id, sort_order, due_at NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_agency_project_milestones_due
  ON agency_project_milestones (due_at)
  WHERE completed_at IS NULL;
`;

const CRM_TASKS_SQL = `
CREATE TABLE IF NOT EXISTS crm_tasks (
  id UUID PRIMARY KEY,
  opportunity_id UUID NOT NULL REFERENCES crm_opportunities(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_crm_tasks_opportunity
  ON crm_tasks (opportunity_id, completed_at NULLS FIRST, due_at NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_crm_tasks_open_due
  ON crm_tasks (due_at)
  WHERE completed_at IS NULL;
`;

const CONTENT_CALENDAR_SQL = `
CREATE TABLE IF NOT EXISTS content_calendar_posts (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  scheduled_on DATE NOT NULL,
  scheduled_time VARCHAR(5),
  channel VARCHAR(32) NOT NULL DEFAULT 'instagram',
  status VARCHAR(24) NOT NULL DEFAULT 'draft',
  script TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  accent VARCHAR(7) NOT NULL DEFAULT '#e85d8a',
  project_id UUID REFERENCES agency_projects(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_calendar_posts_scheduled
  ON content_calendar_posts (scheduled_on DESC, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_calendar_posts_project
  ON content_calendar_posts (project_id, scheduled_on DESC)
  WHERE project_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS content_calendar_assets (
  id UUID PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES content_calendar_posts(id) ON DELETE CASCADE,
  r2_key TEXT,
  content_type VARCHAR(128) NOT NULL,
  filename TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  dev_data BYTEA,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_calendar_assets_post
  ON content_calendar_assets (post_id, sort_order ASC, created_at ASC);
`;

const CONTENT_CALENDAR_DIGEST_PREFS_SQL = `
CREATE TABLE IF NOT EXISTS content_calendar_digest_prefs (
  email TEXT PRIMARY KEY,
  daily_digest_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  include_linkedin BOOLEAN NOT NULL DEFAULT TRUE,
  include_x BOOLEAN NOT NULL DEFAULT TRUE,
  include_trending_x BOOLEAN NOT NULL DEFAULT TRUE,
  look_ahead_days SMALLINT NOT NULL DEFAULT 7,
  last_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_content_calendar_digest_prefs_enabled
  ON content_calendar_digest_prefs (daily_digest_enabled)
  WHERE daily_digest_enabled = TRUE;
`;

const CONTENT_CALENDAR_DIGEST_EXPIRED_SQL = `
ALTER TABLE content_calendar_digest_prefs
  ADD COLUMN IF NOT EXISTS include_expired_recycle BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE content_calendar_digest_prefs
  ADD COLUMN IF NOT EXISTS expired_lookback_days SMALLINT NOT NULL DEFAULT 60;
`;

const AGENCY_APPROVALS_SQL = `
CREATE TABLE IF NOT EXISTS agency_approvals (
  id UUID PRIMARY KEY,
  kind VARCHAR(48) NOT NULL,
  resource_key TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  status VARCHAR(24) NOT NULL DEFAULT 'pending',
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  channels TEXT NOT NULL DEFAULT '',
  decided_via VARCHAR(24),
  result_note TEXT,
  error_message TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agency_approvals_pending
  ON agency_approvals (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agency_approvals_resource
  ON agency_approvals (kind, resource_key, created_at DESC);
`;

const SCHEMA_MIGRATIONS_SQL = `
CREATE TABLE IF NOT EXISTS stackwise_schema_migrations (
  name TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  checksum TEXT,
  description TEXT
);
CREATE INDEX IF NOT EXISTS idx_stackwise_schema_migrations_applied_at
  ON stackwise_schema_migrations (applied_at DESC);
`;

const MARC_CONVERSATIONS_SQL = `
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
`;

const GROWTH_LINKEDIN_INBOX_SQL = `
CREATE TABLE IF NOT EXISTS growth_linkedin_sync_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_kind VARCHAR(24) NOT NULL,
  external_key TEXT NOT NULL UNIQUE,
  sender_label TEXT,
  title TEXT,
  preview TEXT,
  thread_url TEXT,
  occurred_at TIMESTAMPTZ,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw_json JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS growth_linkedin_sync_items_kind_synced
  ON growth_linkedin_sync_items (item_kind, synced_at DESC);
CREATE TABLE IF NOT EXISTS growth_linkedin_reply_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES growth_linkedin_sync_items(id) ON DELETE CASCADE,
  body_text TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'pending_review',
  revision_notes TEXT,
  approval_id UUID REFERENCES agency_approvals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS growth_linkedin_reply_drafts_status
  ON growth_linkedin_reply_drafts (status, updated_at DESC);
`;

const MARC_OPERATOR_CONTEXT_SQL = `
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
`;

const AGENCY_DELIVERY_PORTAL_INVITES_SQL = `
CREATE TABLE IF NOT EXISTS agency_delivery_portal_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES agency_projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, email)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_agency_delivery_portal_token
  ON agency_delivery_portal_invites (token_hash)
  WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_agency_delivery_portal_project
  ON agency_delivery_portal_invites (project_id, created_at DESC);
`;

const PAYMENT_LINK_REMINDER_DELIVERIES_SQL = `
CREATE TABLE IF NOT EXISTS payment_link_reminder_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_link_id UUID NOT NULL REFERENCES payment_links(id) ON DELETE CASCADE,
  day_key TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (payment_link_id, day_key)
);
CREATE INDEX IF NOT EXISTS idx_payment_link_reminder_day
  ON payment_link_reminder_deliveries (day_key);
`;

const JOB_APPLICATIONS_SQL = `
CREATE TABLE IF NOT EXISTS crm_job_applications (
  id UUID PRIMARY KEY,
  opportunity_id UUID REFERENCES crm_opportunities(id) ON DELETE SET NULL,
  growth_lead_id UUID REFERENCES growth_leads(id) ON DELETE SET NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL,
  response_status TEXT NOT NULL DEFAULT 'pending',
  employer_label TEXT,
  role_title TEXT,
  source_post_url TEXT,
  apply_url TEXT,
  reply_preview TEXT,
  outcome_notes TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_job_applications_applied
  ON crm_job_applications (applied_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_applications_opportunity
  ON crm_job_applications (opportunity_id, applied_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_job_applications_dedupe
  ON crm_job_applications (
    COALESCE(opportunity_id::text, ''),
    channel,
    COALESCE(source_post_url, '')
  );
`;

const BRAND_ASSET_EXTERNAL_R2_SQL = `
ALTER TABLE brand_guideline_assets
  ADD COLUMN IF NOT EXISTS external_url TEXT;
ALTER TABLE brand_guideline_assets
  ADD COLUMN IF NOT EXISTS r2_key TEXT;
ALTER TABLE brand_guideline_assets
  ALTER COLUMN data DROP NOT NULL;
`;

const HOT_PATH_INDEXES_SQL = `
CREATE INDEX IF NOT EXISTS idx_growth_outreach_items_lead_status
  ON growth_outreach_items (lead_id, status);
CREATE INDEX IF NOT EXISTS idx_growth_outreach_items_response_notes
  ON growth_outreach_items (response_notes)
  WHERE response_notes IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_growth_leads_status_score
  ON growth_leads (pipeline_status, composite_score DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_fit_updated
  ON crm_opportunities (fit_score DESC, updated_at DESC);
`;

const INTEGRATION_CREDENTIALS_SQL = `
CREATE TABLE IF NOT EXISTS integration_credentials (
  id UUID PRIMARY KEY,
  provider TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('api_key', 'oauth', 'session_cookie', 'basic', 'custom')),
  label TEXT NOT NULL DEFAULT 'default',
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  expires_at TIMESTAMPTZ,
  refresh_expires_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked', 'error')),
  last_used_at TIMESTAMPTZ,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_integration_credentials_lookup
  ON integration_credentials (provider, kind, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_integration_credentials_active_label
  ON integration_credentials (provider, kind, label)
  WHERE status = 'active';
`;


const EMMA_BRIDGE_SQL = `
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

ALTER TABLE marc_messages DROP CONSTRAINT IF EXISTS marc_messages_role_check;
ALTER TABLE marc_messages ADD CONSTRAINT marc_messages_role_check
  CHECK (role IN ('user', 'marc', 'system', 'emma'));
ALTER TABLE marc_messages DROP CONSTRAINT IF EXISTS marc_messages_source_check;
ALTER TABLE marc_messages ADD CONSTRAINT marc_messages_source_check
  CHECK (source IN ('slack', 'admin', 'emma-bridge'));
`;

export const MIGRATION_STATEMENTS = [
  ...splitStatements(INIT_SQL),
  ...splitStatements(KPAY_IS_TEST_SQL),
  ...splitStatements(PAYMENT_AUDIT_LOGS_SQL),
  ...splitStatements(PAYMENT_AUDIT_IP_GEO_SQL),
  ...splitStatements(ALLOWED_PAYMENT_METHODS_SQL),
  ...splitStatements(MANUAL_PAYMENT_FIELDS_SQL),
  ...splitStatements(PAYSTACK_REFERENCE_SQL),
  ...splitStatements(MAINTENANCE_SUBSCRIPTIONS_SQL),
  ...splitStatements(GROWTH_ENGINE_SQL),
  ...splitStatements(GROWTH_SESSION_HEALTH_SQL),
  ...splitStatements(GROWTH_LEAD_PROFILE_SQL),
  ...splitStatements(GROWTH_CONNECT_BROWSER_SESSIONS_SQL),
  ...splitStatements(CONTRACT_ENGAGEMENTS_SQL),
  ...splitStatements(CONTRACT_ENGAGEMENTS_V2_SQL),
  ...splitStatements(GROWTH_SIGNAL_POSTED_AT_SQL),
  ...splitStatements(INTEGRATIONS_SQL),
  ...splitStatements(CRM_SQL),
  ...splitStatements(BRAND_PORTAL_SQL),
  ...splitStatements(BRAND_GUIDELINES_SQL),
  ...splitStatements(GROWTH_OUTREACH_SQL),
  ...splitStatements(GROWTH_OUTREACH_RESPONSE_SQL),
  ...splitStatements(INSTAGRAM_SQL),
  ...splitStatements(INSTAGRAM_PHASE62_SQL),
  ...splitStatements(INSTAGRAM_FACEBOOK_SECRET_SQL),
  ...splitStatements(INSTAGRAM_ACCOUNT_WEBHOOKS_SQL),
  ...splitStatements(INSTAGRAM_OPERATOR_GRANTS_SQL),
  ...splitStatements(INSTAGRAM_INBOX_SQL),
  ...splitStatements(INSTAGRAM_DELIVERY_TRIGGER_ID_SQL),
  ...splitStatements(INSTAGRAM_DELIVERY_RECIPIENT_DEDUPE_SQL),
  ...splitStatements(INSTAGRAM_PROFILE_SYNCED_AT_SQL),
  ...splitStatements(CRM_TASKS_SQL),
  ...splitStatements(AGENCY_PROJECTS_SQL),
  ...splitStatements(JOB_APPLICATIONS_SQL),
  ...splitStatements(CONTENT_CALENDAR_SQL),
  ...splitStatements(CONTENT_CALENDAR_OPERATOR_GRANTS_SQL),
  ...splitStatements(ADMIN_PORTAL_SCOPE_GRANTS_SQL),
  ...splitStatements(CONTENT_CALENDAR_DIGEST_PREFS_SQL),
  ...splitStatements(CONTENT_CALENDAR_DIGEST_EXPIRED_SQL),
  ...splitStatements(AGENCY_APPROVALS_SQL),
  ...splitStatements(MARC_CONVERSATIONS_SQL),
  ...splitStatements(PAYMENT_LINK_REMINDER_DELIVERIES_SQL),
  ...splitStatements(AGENCY_DELIVERY_PORTAL_INVITES_SQL),
  ...splitStatements(GROWTH_LINKEDIN_INBOX_SQL),
  ...splitStatements(MARC_OPERATOR_CONTEXT_SQL),
  ...splitStatements(AGENCY_ASSIGNEES_SQL),
  ...splitStatements(HOT_PATH_INDEXES_SQL),
  ...splitStatements(BRAND_ASSET_EXTERNAL_R2_SQL),
  ...splitStatements(INTEGRATION_CREDENTIALS_SQL),
  ...splitStatements(EMMA_BRIDGE_SQL),
  ...splitStatements(SCHEMA_MIGRATIONS_SQL),
];
