import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/admin/agency-overview", () => ({
  getAgencyOverview: vi.fn(async () => ({
    revenue: {
      openPaymentLinks: 2,
      draftPaymentLinks: 1,
      paidLast30Days: 4,
      pendingAgreements: 1,
      openInvoicesStale7d: 0,
      openInvoicesStale30d: 0,
      agreementsStale14d: 0,
      activeSubscriptions: 3,
      recentPaymentLinks: [
        {
          id: "1",
          slug: "a",
          customerName: "Acme",
          status: "SENT",
          amountUsd: 1200,
          updatedAt: "2026-03-01T00:00:00.000Z",
        },
      ],
      recentAgreements: [
        {
          id: "2",
          slug: "b",
          title: "SOW Acme",
          status: "SENT",
          customerName: "Acme",
          updatedAt: "2026-03-01T00:00:00.000Z",
        },
      ],
    },
    growth: { triageLeads: 0 },
    operations: { pendingApprovals: 1, followUpsDue: 0 },
    brand: { publishedBrands: 0, portalMembers: 0 },
    integrations: {
      ingestSecretConfigured: true,
      services: [],
      platformSessions: [],
    },
    delivery: { dueSoon: [] },
    jobApplications: { stats: { total: 0, awaiting: 0, applied: 0 }, recent: [] },
    crm: { activeOpportunities: 0, byStage: [], recent: [] },
    instagram: { status: { dryRunMode: false }, metrics: { failedThisWeek: 0, queuedNow: 0 } },
  })),
}));

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => true,
}));

describe("formatMarcRevenueSummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("includes counts and open samples", async () => {
    const { formatMarcRevenueSummary } = await import("./marc-revenue-summary");
    const text = await formatMarcRevenueSummary();
    expect(text).toMatch(/Revenue & collection/);
    expect(text).toMatch(/2 payment links open/);
    expect(text).toMatch(/Acme.*\$1,200/);
    expect(text).toMatch(/SOW Acme/);
    expect(text).toMatch(/Approvals/);
  });
});