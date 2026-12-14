import { afterEach, describe, expect, it } from "vitest";
import { buildAgencyAttentionItems, countUrgentAttention } from "@/lib/admin/agency-attention";
import type { AgencyOverviewPayload } from "@/lib/admin/agency-overview-types";

function minimalOverview(
  overrides: Partial<AgencyOverviewPayload> = {},
): AgencyOverviewPayload {
  return {
    crm: { activeOpportunities: 0, byStage: [], recent: [] },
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
    growth: { triageLeads: 0 },
    operations: { pendingApprovals: 0, followUpsDue: 0 },
    brand: { publishedBrands: 0, portalMembers: 0 },
    instagram: {
      status: {
        metaAppCount: 0,
        connectedAccounts: 0,
        activeCampaigns: 0,
        lastWebhookAt: null,
        lastSendAt: null,
        webhookUrlPattern: "/api/webhooks/meta/{slug}",
        dryRunMode: false,
      },
      metrics: {
        failedThisWeek: 0,
        queuedNow: 0,
        sentThisWeek: 0,
        pausedCampaigns: 0,
      },
    },
    integrations: {
      ingestSecretConfigured: true,
      services: [],
      platformSessions: [
        {
          platform: "linkedin",
          connected: true,
          sessionStatus: "active",
          updatedAt: null,
          lastSyncAt: null,
          displayLabel: null,
          lastHealthCheckAt: null,
          lastError: null,
          connectedAccountLabel: null,
        },
        {
          platform: "x",
          connected: false,
          sessionStatus: "disconnected",
          updatedAt: null,
          lastSyncAt: null,
          displayLabel: null,
          lastHealthCheckAt: null,
          lastError: null,
          connectedAccountLabel: null,
        },
      ],
    },
    delivery: { dueSoon: [] },
    jobApplications: {
      stats: {
        submittedLast7Days: 0,
        submittedLast30Days: 0,
        xReplyCount: 0,
        atsCount: 0,
        pendingResponse: 0,
      },
      recent: [],
    },
    ...overrides,
  };
}

describe("buildAgencyAttentionItems", () => {
  const prevThresholds = process.env.AGENCY_ALERT_THRESHOLDS;

  afterEach(() => {
    if (prevThresholds === undefined) delete process.env.AGENCY_ALERT_THRESHOLDS;
    else process.env.AGENCY_ALERT_THRESHOLDS = prevThresholds;
  });

  it("flags Marc approvals and follow-ups first", () => {
    const data = minimalOverview({
      operations: { pendingApprovals: 2, followUpsDue: 1 },
    });
    const items = buildAgencyAttentionItems(data);
    expect(items[0]?.href).toBe("/admin/approvals");
    expect(items.some((i) => i.label.includes("Marc send"))).toBe(true);
    expect(items.some((i) => i.label.includes("follow-up"))).toBe(true);
  });

  it("honors AGENCY_ALERT_THRESHOLDS for triage backlog", () => {
    process.env.AGENCY_ALERT_THRESHOLDS = JSON.stringify({ triageLeadsMin: 12 });
    const data = minimalOverview({ growth: { triageLeads: 3 } });
    expect(
      buildAgencyAttentionItems(data).some((i) => i.href === "/admin/growth/inbox"),
    ).toBe(false);
    const busy = minimalOverview({ growth: { triageLeads: 12 } });
    expect(
      buildAgencyAttentionItems(busy).some((i) => i.label.includes("12 leads")),
    ).toBe(true);
  });

  it("flags triage and urgent IG failures", () => {
    const data = minimalOverview({
      growth: { triageLeads: 3 },
      instagram: {
        status: {
          metaAppCount: 1,
          connectedAccounts: 1,
          activeCampaigns: 0,
          lastWebhookAt: null,
          lastSendAt: null,
          webhookUrlPattern: "/api/webhooks/meta/{slug}",
          dryRunMode: false,
        },
        metrics: {
          failedThisWeek: 2,
          queuedNow: 0,
          sentThisWeek: 0,
          pausedCampaigns: 0,
        },
      },
    });
    const items = buildAgencyAttentionItems(data);
    expect(items).toHaveLength(2);
    expect(countUrgentAttention(items)).toBe(2);
  });

  it("returns empty when nothing needs attention", () => {
    expect(buildAgencyAttentionItems(minimalOverview())).toEqual([]);
  });

  it("flags delivery milestones due soon", () => {
    const data = minimalOverview({
      delivery: {
        dueSoon: [
          {
            projectId: "p1",
            projectTitle: "Acme",
            clientName: "Acme Ltd",
            milestoneId: "m1",
            title: "Launch",
            dueAt: "2026-12-15T00:00:00.000Z",
          },
        ],
      },
    });
    const items = buildAgencyAttentionItems(data);
    expect(items.some((i) => i.href === "/admin/projects" && i.label.includes("milestone"))).toBe(
      true,
    );
  });

  it("prioritises stale agreements over generic pending count", () => {
    const data = minimalOverview({
      revenue: {
        openPaymentLinks: 0,
        draftPaymentLinks: 0,
        paidLast30Days: 0,
        openInvoicesStale7d: 0,
        openInvoicesStale30d: 0,
        pendingAgreements: 5,
        agreementsStale14d: 2,
        activeSubscriptions: 0,
        recentPaymentLinks: [],
        recentAgreements: [],
      },
    });
    const items = buildAgencyAttentionItems(data);
    expect(items.some((i) => i.label.includes("14+ days"))).toBe(true);
    expect(items.some((i) => i.label.includes("5 agreements waiting"))).toBe(false);
  });

  it("flags missing ingest secret and expired LinkedIn session", () => {
    const data = minimalOverview({
      integrations: {
        ingestSecretConfigured: false,
        services: [],
        platformSessions: [
          {
            platform: "linkedin",
            connected: true,
            sessionStatus: "expired",
            updatedAt: null,
            lastSyncAt: null,
            displayLabel: null,
            lastHealthCheckAt: null,
            lastError: null,
            connectedAccountLabel: null,
          },
          {
            platform: "x",
            connected: false,
            sessionStatus: "disconnected",
            updatedAt: null,
            lastSyncAt: null,
            displayLabel: null,
            lastHealthCheckAt: null,
            lastError: null,
            connectedAccountLabel: null,
          },
        ],
      },
    });
    const items = buildAgencyAttentionItems(data);
    expect(items.some((i) => i.href === "/admin/integrations")).toBe(true);
    expect(items.some((i) => i.label.includes("LinkedIn sign-in"))).toBe(true);
  });
});