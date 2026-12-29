import "server-only";

import { listDueMilestones } from "@/lib/agency/projects";
import type { AgencyDueMilestone } from "@/lib/agency/types";
import type {
  AgencyCrmStageCount,
  AgencyOverviewPayload,
  AgencyRecentAgreement,
  AgencyRecentPaymentLink,
} from "@/lib/admin/agency-overview-types";
import { crmAutoPipelineMinScore } from "@/lib/crm/auto-sync";
import { listOpportunities } from "@/lib/crm/repository";
import { crmStageLabels } from "@/lib/crm/types";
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
import { countFollowUpsDue } from "@/lib/growth/outreach-run";
import { countPendingApprovals } from "@/lib/ops/approvals";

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
    scalarRow,
    igStatus,
    igMetrics,
    integrations,
    recent,
    recentPaymentLinkRows,
    contractAgg,
    recentAgreementRows,
    dueMilestones,
    jobAppStats,
    jobAppRecent,
    pendingApprovalsCount,
    followUpsDueCount,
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
    // Scalar counts in one round trip instead of three.
    asRows<{
      triage: number;
      brands: number;
      members: number;
      active_subscriptions: number;
    }>(
      await sql`
        SELECT
          (
            SELECT COUNT(*)::int
            FROM growth_leads l
            LEFT JOIN growth_signals s ON s.id = l.signal_id
            WHERE l.pipeline_status IN ('new', 'reviewed')
              AND l.composite_score >= ${minFit}
              AND COALESCE(s.source_url, '') NOT ILIKE '%example.com%'
              AND COALESCE(s.source_url, '') NOT ILIKE '%phase-a-probe%'
              AND COALESCE(s.source_url, '') NOT ILIKE '%huginn-smoke%'
          ) AS triage,
          (SELECT COUNT(*)::int FROM brand_guidelines) AS brands,
          (
            SELECT COUNT(*)::int FROM brand_portal_members WHERE active = TRUE
          ) AS members,
          (
            SELECT COUNT(*)::int FROM maintenance_subscriptions
            WHERE status = 'ACTIVE'
          ) AS active_subscriptions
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
    // Slim queries: overview needs 5 recent rows + counts, not full tables.
    // Demo-slug exclusion matches isDemoAdminSlug (trimmed, case-insensitive).
    asRows<{
      id: string;
      slug: string;
      customer_name: string;
      status: string;
      amount_usd: number | string;
      updated_at: string;
    }>(
      await sql`
        SELECT id, slug, customer_name, status, amount_usd, updated_at
        FROM payment_links
        WHERE kpay_is_test = false
          AND (slug IS NULL OR btrim(slug) NOT ILIKE 'demo-%')
        ORDER BY created_at DESC
        LIMIT 5
      `,
    ),
    asRows<{ pending: number; stale_14d: number }>(
      await sql`
        SELECT
          (
            SELECT COUNT(*)::int
            FROM (
              SELECT status, slug FROM contract_engagements
              ORDER BY created_at DESC
              LIMIT 500
            ) recent_contracts
            WHERE status = ANY(${PENDING_CONTRACT_STATUSES})
              AND (slug IS NULL OR btrim(slug) NOT ILIKE 'demo-%')
          ) AS pending,
          (
            SELECT COUNT(*)::int
            FROM contract_engagements
            WHERE status IN ('SENT', 'FEEDBACK_RECEIVED')
              AND sent_at IS NOT NULL
              AND sent_at < NOW() - INTERVAL '14 days'
              AND slug NOT ILIKE 'demo-%'
          ) AS stale_14d
      `,
    ),
    asRows<{
      id: string;
      slug: string;
      title: string;
      status: string;
      customer_name: string;
      updated_at: string;
      sent_at: string | null;
    }>(
      await sql`
        SELECT id, slug, title, status, customer_name, updated_at, sent_at
        FROM (
          SELECT id, slug, title, status, customer_name, updated_at, sent_at, created_at
          FROM contract_engagements
          ORDER BY created_at DESC
          LIMIT 500
        ) recent_contracts
        WHERE slug IS NULL OR btrim(slug) NOT ILIKE 'demo-%'
        ORDER BY created_at DESC
        LIMIT 5
      `,
    ),
    listDueMilestones({ withinDays: 14, limit: 8 }),
    getJobApplicationStats(),
    listJobApplications({ limit: 6 }),
    countPendingApprovals(),
    countFollowUpsDue(),
  ]);

  const byStageMap = new Map(stageRows.map((r) => [r.stage, r.count]));
  const byStage: AgencyCrmStageCount[] = ACTIVE_CRM_STAGES.map((stage) => ({
    stage,
    label: crmStageLabels[stage],
    count: byStageMap.get(stage) ?? 0,
  }));

  const activeOpportunities = byStage.reduce((sum, row) => sum + row.count, 0);

  const pendingAgreements = contractAgg[0]?.pending ?? 0;

  const agreementsStale14d = contractAgg[0]?.stale_14d ?? 0;

  const activeSubscriptions = scalarRow[0]?.active_subscriptions ?? 0;

  const recentPaymentLinks: AgencyRecentPaymentLink[] = recentPaymentLinkRows.map(
    (link) => ({
      id: link.id,
      slug: link.slug,
      customerName: link.customer_name,
      status: link.status as AgencyRecentPaymentLink["status"],
      amountUsd: Number(link.amount_usd),
      updatedAt: new Date(link.updated_at).toISOString(),
    }),
  );

  const recentAgreements: AgencyRecentAgreement[] = recentAgreementRows.map((c) => {
    const sentAtMs = c.sent_at ? new Date(c.sent_at).getTime() : null;
    const daysWithClient =
      sentAtMs && (c.status === "SENT" || c.status === "FEEDBACK_RECEIVED")
        ? Math.floor((Date.now() - sentAtMs) / 86_400_000)
        : null;
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      status: c.status as ContractStatus,
      customerName: c.customer_name,
      updatedAt: new Date(c.updated_at).toISOString(),
      sentAt: sentAtMs ? new Date(sentAtMs).toISOString() : null,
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
      triageLeads: scalarRow[0]?.triage ?? 0,
    },
    operations: {
      pendingApprovals: pendingApprovalsCount,
      followUpsDue: followUpsDueCount,
    },
    brand: {
      publishedBrands: scalarRow[0]?.brands ?? 0,
      portalMembers: scalarRow[0]?.members ?? 0,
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