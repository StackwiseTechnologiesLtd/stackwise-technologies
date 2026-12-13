import "server-only";

import { listDueMilestones } from "@/lib/agency/projects";
import type { AgencyDueMilestone } from "@/lib/agency/types";
import type {
  AgencyCrmStageCount,
  AgencyOverviewPayload,
  AgencyRecentAgreement,
  AgencyRecentPaymentLink,
} from "@/lib/admin/agency-overview-types";
import { isDemoAdminSlug } from "@/lib/admin/demo-admin-slugs";
import { crmAutoPipelineMinScore } from "@/lib/crm/auto-sync";
import { listOpportunities } from "@/lib/crm/repository";
import { crmStageLabels } from "@/lib/crm/types";
import { listContractEngagements } from "@/lib/db/contracts";
import { listPaymentLinks } from "@/lib/db/payment-links";
import { listMaintenanceSubscriptions } from "@/lib/db/maintenance-subscriptions";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { pipelineStatuses, type PipelineStatus } from "@/lib/growth/types";
import {
  getIntegrationsStatus,
} from "@/lib/integrations/repository";
import {
  getInstagramDeliveryMetrics,
  getInstagramOpsStatus,
} from "@/lib/instagram/repository";
import type { ContractStatus } from "@/lib/contracts/types";
import {
  getJobApplicationStats,
  listJobApplications,
} from "@/lib/jobs/applications";
import { listFollowUpsDue } from "@/lib/growth/outreach-run";
import { listPendingApprovals } from "@/lib/ops/approvals";

export type {
  AgencyCrmStageCount,
  AgencyOverviewPayload,
  AgencyRecentAgreement,
  AgencyRecentPaymentLink,
} from "@/lib/admin/agency-overview-types";

const ACTIVE_CRM_STAGES: PipelineStatus[] = pipelineStatuses.filter(
  (s) => s !== "lost" && s !== "not_a_fit",
);

const PENDING_CONTRACT_STATUSES: ContractStatus[] = [
  "PENDING_REVIEW",
  "SENT",
  "FEEDBACK_RECEIVED",
  "GENERATING",
  "GENERATION_FAILED",
];

async function ready() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required");
  }
  await ensureSchema();
}

export async function getAgencyOverview(): Promise<AgencyOverviewPayload> {
  await ready();
  const sql = getSql();
  const minFit = crmAutoPipelineMinScore();

  const [
    stageRows,
    paymentAgg,
    growthRow,
    brandRow,
    igStatus,
    igMetrics,
    integrations,
    recent,
    paymentLinksRaw,
    contractsRaw,
    subscriptions,
    dueMilestones,
    jobAppStats,
    jobAppRecent,
    pendingApprovals,
    followUpsDue,
  ] = await Promise.all([
    asRows<{ stage: string; count: number }>(
      await sql`
        SELECT stage, COUNT(*)::int AS count
        FROM crm_opportunities
        WHERE fit_score >= ${minFit}
          AND stage = ANY(${ACTIVE_CRM_STAGES})
        GROUP BY stage
      `,
    ),
    asRows<{
      open_count: number;
      draft_count: number;
      paid_30d: number;
      stale_7d: number;
      stale_30d: number;
    }>(
      await sql`
        SELECT
          COUNT(*) FILTER (
            WHERE status IN ('SENT', 'PENDING')
              AND COALESCE(kpay_is_test, false) = false
              AND slug NOT ILIKE 'demo-%'
          )::int AS open_count,
          COUNT(*) FILTER (
            WHERE status = 'DRAFT'
              AND COALESCE(kpay_is_test, false) = false
              AND slug NOT ILIKE 'demo-%'
          )::int AS draft_count,
          COUNT(*) FILTER (
            WHERE status = 'PAID'
              AND COALESCE(kpay_is_test, false) = false
              AND slug NOT ILIKE 'demo-%'
              AND paid_at > NOW() - INTERVAL '30 days'
          )::int AS paid_30d,
          COUNT(*) FILTER (
            WHERE status IN ('SENT', 'PENDING')
              AND COALESCE(kpay_is_test, false) = false
              AND slug NOT ILIKE 'demo-%'
              AND COALESCE(sent_at, created_at) < NOW() - INTERVAL '7 days'
          )::int AS stale_7d,
          COUNT(*) FILTER (
            WHERE status IN ('SENT', 'PENDING')
              AND COALESCE(kpay_is_test, false) = false
              AND slug NOT ILIKE 'demo-%'
              AND COALESCE(sent_at, created_at) < NOW() - INTERVAL '30 days'
          )::int AS stale_30d
        FROM payment_links
      `,
    ),
    asRows<{ triage: number }>(
      await sql`
        SELECT COUNT(*)::int AS triage
        FROM growth_leads l
        LEFT JOIN growth_signals s ON s.id = l.signal_id
        WHERE l.pipeline_status IN ('new', 'reviewed')
          AND l.composite_score >= ${minFit}
          AND COALESCE(s.source_url, '') NOT ILIKE '%example.com%'
          AND COALESCE(s.source_url, '') NOT ILIKE '%phase-a-probe%'
          AND COALESCE(s.source_url, '') NOT ILIKE '%huginn-smoke%'
      `,
    ),
    asRows<{ brands: number; members: number }>(
      await sql`
        SELECT
          (SELECT COUNT(*)::int FROM brand_guidelines) AS brands,
          (
            SELECT COUNT(*)::int FROM brand_portal_members WHERE active = TRUE
          ) AS members
      `,
    ),
    getInstagramOpsStatus(),
    getInstagramDeliveryMetrics(),
    getIntegrationsStatus(),
    listOpportunities({
      limit: 10,
      view: "high_fit",
      leadSource: "harvest",
    }),
    listPaymentLinks("production"),
    listContractEngagements(),
    listMaintenanceSubscriptions(),
    listDueMilestones({ withinDays: 14, limit: 8 }),
    getJobApplicationStats(),
    listJobApplications({ limit: 6 }),
    listPendingApprovals(),
    listFollowUpsDue(50),
  ]);

  const paymentLinks = paymentLinksRaw.filter((link) => !isDemoAdminSlug(link.slug));
  const contracts = contractsRaw.filter((c) => !isDemoAdminSlug(c.slug));

  const byStageMap = new Map(stageRows.map((r) => [r.stage, r.count]));
  const byStage: AgencyCrmStageCount[] = ACTIVE_CRM_STAGES.map((stage) => ({
    stage,
    label: crmStageLabels[stage],
    count: byStageMap.get(stage) ?? 0,
  }));

  const activeOpportunities = byStage.reduce((sum, row) => sum + row.count, 0);

  const pendingAgreements = contracts.filter((c) =>
    PENDING_CONTRACT_STATUSES.includes(c.status),
  ).length;

  const staleAgreementRows = asRows<{ count: number }>(
    await sql`
      SELECT COUNT(*)::int AS count
      FROM contract_engagements
      WHERE status IN ('SENT', 'FEEDBACK_RECEIVED')
        AND sent_at IS NOT NULL
        AND sent_at < NOW() - INTERVAL '14 days'
        AND slug NOT ILIKE 'demo-%'
    `,
  );
  const agreementsStale14d = staleAgreementRows[0]?.count ?? 0;

  const activeSubscriptions = subscriptions.filter((s) => s.status === "ACTIVE").length;

  const recentPaymentLinks: AgencyRecentPaymentLink[] = paymentLinks
    .slice(0, 5)
    .map((link) => ({
      id: link.id,
      slug: link.slug,
      customerName: link.customerName,
      status: link.status,
      amountUsd: link.amountUsd,
      updatedAt: new Date(link.updatedAt).toISOString(),
    }));

  const recentAgreements: AgencyRecentAgreement[] = contracts.slice(0, 5).map((c) => {
    const daysWithClient =
      c.sentAt && (c.status === "SENT" || c.status === "FEEDBACK_RECEIVED")
        ? Math.floor((Date.now() - c.sentAt) / 86_400_000)
        : null;
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      status: c.status,
      customerName: c.customerName,
      updatedAt: new Date(c.updatedAt).toISOString(),
      sentAt: c.sentAt ? new Date(c.sentAt).toISOString() : null,
      daysWithClient,
    };
  });

  return {
    crm: {
      activeOpportunities,
      byStage,
      recent,
    },
    revenue: {
      openPaymentLinks: paymentAgg[0]?.open_count ?? 0,
      draftPaymentLinks: paymentAgg[0]?.draft_count ?? 0,
      paidLast30Days: paymentAgg[0]?.paid_30d ?? 0,
      openInvoicesStale7d: paymentAgg[0]?.stale_7d ?? 0,
      openInvoicesStale30d: paymentAgg[0]?.stale_30d ?? 0,
      pendingAgreements,
      agreementsStale14d,
      activeSubscriptions,
      recentPaymentLinks,
      recentAgreements,
    },
    growth: {
      triageLeads: growthRow[0]?.triage ?? 0,
    },
    operations: {
      pendingApprovals: pendingApprovals.length,
      followUpsDue: followUpsDue.length,
    },
    brand: {
      publishedBrands: brandRow[0]?.brands ?? 0,
      portalMembers: brandRow[0]?.members ?? 0,
    },
    instagram: {
      status: igStatus,
      metrics: igMetrics,
    },
    integrations: {
      ingestSecretConfigured: integrations.ingestSecretConfigured,
      services: integrations.services,
      platformSessions: integrations.platformSessions,
    },
    delivery: {
      dueSoon: dueMilestones as AgencyDueMilestone[],
    },
    jobApplications: {
      stats: jobAppStats,
      recent: jobAppRecent,
    },
  };
}