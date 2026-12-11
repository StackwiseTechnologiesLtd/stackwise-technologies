export type OutreachTotals = {
  processed: number;
  sent: number;
  no_email: number;
  invalid_email: number;
  failed: number;
  used_ai: number;
};

export type GrowthOutreachRun = {
  id: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  totals: OutreachTotals;
  createdBy: string | null;
};

export const outreachResponseStatuses = [
  "unknown",
  "no_reply",
  "replied",
  "bounced",
  "not_interested",
] as const;

export type OutreachResponseStatus = (typeof outreachResponseStatuses)[number];

export type GrowthOutreachItem = {
  id: string;
  runId: string;
  leadId: string | null;
  recipientName: string | null;
  recipientEmail: string | null;
  companyName: string | null;
  profileUrl: string | null;
  subjectLine: string;
  bodyText: string;
  status: string;
  errorMessage: string | null;
  sentAt: string | null;
  usedAi: boolean;
  createdAt: string;
  responseStatus: OutreachResponseStatus;
  responseMarkedAt: string | null;
  responseNotes: string | null;
};

export type RunOutreachOptions = {
  limit?: number;
  offset?: number;
  send?: boolean;
  createdBy?: string | null;
  /** Only leads with this growth_leads.lead_source (e.g. firecrawl). */
  leadSource?: string | null;
  /** Write CSV/MD under repo exports/ (CLI only). */
  writeExportFiles?: boolean;
  /** Overrides GROWTH_OUTREACH_SEND. Slack always passes approval. */
  delivery?: "dry" | "immediate" | "approval";
  /** Skip anyone who already has a draft, and take the newest leads first. */
  onlyUndrafted?: boolean;
  /** When set, only these growth_leads ids are drafted (order preserved). */
  leadIds?: string[];
};
