import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ops/company-pulse", () => ({
  getCompanyPulse: vi.fn(async () => ({
    pendingApprovals: 2,
    followUpsDue: 3,
    triageLeads: 5,
    instagramFailed24h: 0,
    crmActive: 4,
    headline: "2 sends waiting on you · 3 follow-ups due",
  })),
}));

vi.mock("@/lib/crm/pipeline-summary", () => ({
  getCrmPipelineSummary: vi.fn(async () => ({
    activeOpportunities: 4,
    newThisWeek: 1,
    byStage: [
      { stage: "new", label: "New", count: 4 },
      { stage: "qualified", label: "Qualified", count: 0 },
    ],
  })),
}));

vi.mock("@/lib/ops/approvals", () => ({
  listPendingApprovals: vi.fn(async () => [
    { id: "1", title: "Send 2 outreach emails", kind: "outreach_send" },
  ]),
}));

vi.mock("@/lib/admin/agency-overview", () => ({
  getAgencyOverview: vi.fn(async () => ({
    revenue: {
      openPaymentLinks: 0,
      draftPaymentLinks: 0,
      paidLast30Days: 0,
      openInvoicesStale7d: 0,
      openInvoicesStale30d: 0,
      pendingAgreements: 0,
      agreementsStale14d: 0,
      activeSubscriptions: 0,
      recentPaymentLinks: [],
      recentAgreements: [],
    },
    delivery: { dueSoon: [] },
  })),
}));

vi.mock("@/lib/ops/growth-triage-summary", () => ({
  triageBriefLines: vi.fn(async () => [
    "  – Acme (Huginn, 65% fit)",
    "  → /admin/growth/inbox",
  ]),
}));

describe("formatMarcCompanyBrief", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("includes pulse, queue detail, and suggested order", async () => {
    const { formatMarcCompanyBrief } = await import("./company-brief");
    const text = await formatMarcCompanyBrief();

    expect(text).toMatch(/Today's brief/);
    expect(text).toMatch(/waiting on you/);
    expect(text).toMatch(/Send 2 outreach emails/);
    expect(text).toMatch(/follow-up/);
    expect(text).toMatch(/Suggested order/);
    expect(text).toMatch(/Clear the approval queue/);
    expect(text).toMatch(/promote top 3 to CRM/);
  });
});