export const growthPlatforms = ["linkedin", "x"] as const;
export type GrowthPlatform = (typeof growthPlatforms)[number];

/** Social surface on a lead (includes channels without Playwright harvest). */
export const leadPlatforms = [...growthPlatforms, "instagram"] as const;
export type LeadPlatform = (typeof leadPlatforms)[number];

/** How the lead entered the system (distinct from social platform). */
export const leadSources = [
  "harvest",
  "manual",
  "huginn",
  "freehire",
  "linkedin_jobs",
  "firecrawl",
  "serp_prospect",
  "instagram",
] as const;
export type LeadSource = (typeof leadSources)[number];

/** Social harvest only (Growth → Jobs inbox filter). */
export const jobLeadSources = ["harvest"] as const;
export type JobLeadSource = (typeof jobLeadSources)[number];

export function isJobLeadSource(value: LeadSource): boolean {
  return (jobLeadSources as readonly string[]).includes(value);
}

export function parseLeadSource(value: string | null | undefined): LeadSource {
  if (value && leadSources.includes(value as LeadSource)) {
    return value as LeadSource;
  }
  return "harvest";
}

export const connectModes = ["hosted", "relay", "local"] as const;
export type ConnectMode = (typeof connectModes)[number];

export const pipelineStatuses = [
  "new",
  "reviewed",
  "outreach",
  "replied",
  "booked",
  "won",
  "lost",
  "not_a_fit",
] as const;
export type PipelineStatus = (typeof pipelineStatuses)[number];

export const draftStatuses = [
  "pending_review",
  "approved",
  "rejected",
  "published",
  "failed",
] as const;
export type DraftStatus = (typeof draftStatuses)[number];

export type IcpConfig = {
  titleKeywords: string[];
  titleExclusions: string[];
  intentPhrases: string[];
  locations: string[];
};

export type GrowthSignal = {
  id: string;
  platform: GrowthPlatform;
  sourceUrl: string | null;
  authorName: string | null;
  authorHandle: string | null;
  authorProfileUrl: string | null;
  roleTitle: string | null;
  companyName: string | null;
  bodyText: string;
  contextSummary: string | null;
  ingestedAt: string;
  postedAt: string | null;
  leadSource: LeadSource;
};

export type GrowthLead = {
  id: string;
  signalId: string | null;
  fullName: string;
  roleTitle: string | null;
  companyName: string | null;
  profileUrl: string | null;
  email: string | null;
  platform: LeadPlatform | null;
  leadSource: LeadSource;
  icpScore: number;
  intentScore: number;
  compositeScore: number;
  scoreReasons: string[];
  pipelineStatus: PipelineStatus;
  feedbackNote: string | null;
  profileSummary: string | null;
  /** Post or article URL from the harvested signal, when loaded with a join. */
  sourceUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GrowthDraft = {
  id: string;
  leadId: string | null;
  signalId: string | null;
  platform: GrowthPlatform;
  draftKind: "reply" | "post" | "dm" | "apply_note" | "x_job_apply";
  bodyText: string;
  imageNotes: string | null;
  status: DraftStatus;
  reviewNotes: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  publishError: string | null;
};

export type GrowthInboxItem = {
  lead: GrowthLead;
  signal: GrowthSignal | null;
  draft: GrowthDraft | null;
};

export type IngestSignalInput = {
  platform: GrowthPlatform;
  leadSource?: LeadSource;
  sourceUrl?: string;
  authorName: string;
  authorHandle?: string;
  authorProfileUrl?: string;
  roleTitle?: string;
  companyName?: string;
  bodyText: string;
  contextSummary?: string;
  /** ISO timestamp when the platform says the post was published. */
  postedAt?: string;
  email?: string;
  profileContext?: string;
  rawPayload?: Record<string, unknown>;
};

export const sessionStatuses = [
  "active",
  "expired",
  "challenge",
  "unknown",
  "disconnected",
] as const;
export type SessionStatus = (typeof sessionStatuses)[number];

export type PlatformCredentialStatus = {
  platform: GrowthPlatform;
  connected: boolean;
  updatedAt: string | null;
  lastSyncAt: string | null;
  displayLabel: string | null;
  sessionStatus: SessionStatus;
  lastHealthCheckAt: string | null;
  lastError: string | null;
  connectedAccountLabel: string | null;
};
