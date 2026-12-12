import { getCrmPipelineSummary } from "@/lib/crm/pipeline-summary";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { listPendingApprovals } from "@/lib/ops/approvals";
import { listFollowUpsDue } from "@/lib/growth/outreach-run";

export type CompanyPulse = {
  pendingApprovals: number;
  followUpsDue: number;
  triageLeads: number;
  instagramFailed24h: number;
  crmActive: number;
  headline: string;
};

export async function getCompanyPulse(): Promise<CompanyPulse | null> {
  if (!isDatabaseConfigured()) return null;

  const [pending, followUps, crm] = await Promise.all([
    listPendingApprovals(),
    listFollowUpsDue(20),
    getCrmPipelineSummary(),
  ]);

  await ensureSchema();
  const sql = getSql();

  const triageRows = asRows<{ count: string }>(
    await sql`
      SELECT COUNT(*)::text AS count
      FROM growth_leads l
      LEFT JOIN growth_signals s ON s.id = l.signal_id
      WHERE l.pipeline_status IN ('new', 'reviewed')
        AND COALESCE(s.source_url, '') NOT ILIKE '%example.com%'
        AND COALESCE(s.source_url, '') NOT ILIKE '%phase-a-probe%'
        AND COALESCE(s.source_url, '') NOT ILIKE '%huginn-smoke%'
    `,
  );
  const triageLeads = Number(triageRows[0]?.count ?? 0);

  const igFailRows = asRows<{ count: string }>(
    await sql`
      SELECT COUNT(*)::text AS count FROM instagram_deliveries
      WHERE status = 'failed' AND created_at >= NOW() - INTERVAL '24 hours'
    `,
  );
  const instagramFailed24h = Number(igFailRows[0]?.count ?? 0);

  const pendingApprovals = pending.length;
  const followUpsDue = followUps.length;
  const crmActive = crm?.activeOpportunities ?? 0;

  const parts: string[] = [];
  if (pendingApprovals > 0) {
    parts.push(
      `${pendingApprovals} send${pendingApprovals === 1 ? "" : "s"} waiting on you`,
    );
  }
  if (followUpsDue > 0) {
    parts.push(`${followUpsDue} follow-up${followUpsDue === 1 ? "" : "s"} due`);
  }
  if (triageLeads > 0) {
    parts.push(`${triageLeads} lead${triageLeads === 1 ? "" : "s"} to triage`);
  }
  if (instagramFailed24h > 0) {
    parts.push(`${instagramFailed24h} Instagram fail${instagramFailed24h === 1 ? "" : "s"} (24h)`);
  }

  const headline =
    parts.length > 0
      ? parts.join(" · ")
      : "Marc has the morning loop. Nothing needs a yes right now.";

  return {
    pendingApprovals,
    followUpsDue,
    triageLeads,
    instagramFailed24h,
    crmActive,
    headline,
  };
}