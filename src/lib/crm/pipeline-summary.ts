import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { crmStageLabels } from "@/lib/crm/types";
import { pipelineStatuses, type PipelineStatus } from "@/lib/growth/types";

export type CrmPipelineSummary = {
  activeOpportunities: number;
  byStage: { stage: PipelineStatus; label: string; count: number }[];
  newThisWeek: number;
};

export async function getCrmPipelineSummary(): Promise<CrmPipelineSummary | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();

  const stageRows = asRows<{ stage: string; count: string }>(
    await sql`
      SELECT stage, COUNT(*)::text AS count
      FROM crm_opportunities
      WHERE stage NOT IN ('lost', 'not_a_fit')
      GROUP BY stage
    `,
  );
  const byStageMap = new Map(stageRows.map((r) => [r.stage, Number(r.count) || 0]));
  const byStage = pipelineStatuses
    .filter((s) => s !== "lost" && s !== "not_a_fit")
    .map((stage) => ({
      stage,
      label: crmStageLabels[stage],
      count: byStageMap.get(stage) ?? 0,
    }));

  const activeOpportunities = byStage.reduce((sum, row) => sum + row.count, 0);

  const weekRows = asRows<{ count: string }>(
    await sql`
      SELECT COUNT(*)::text AS count FROM crm_opportunities
      WHERE created_at >= NOW() - INTERVAL '7 days'
        AND stage NOT IN ('lost', 'not_a_fit')
    `,
  );
  const newThisWeek = Number(weekRows[0]?.count ?? 0);

  return { activeOpportunities, byStage, newThisWeek };
}

export async function formatMarcPipelineSummary(): Promise<string> {
  const summary = await getCrmPipelineSummary();
  if (!summary) return "I can't reach the CRM database right now.";
  if (summary.activeOpportunities === 0) {
    return "Pipeline is empty. Promote from Growth inbox or run outreach when you're ready.";
  }
  const lines = [
    `*Pipeline* — ${summary.activeOpportunities} active opportunit${summary.activeOpportunities === 1 ? "y" : "ies"} (${summary.newThisWeek} new this week).`,
  ];
  for (const row of summary.byStage.filter((r) => r.count > 0)) {
    lines.push(`• ${row.label}: ${row.count}`);
  }
  return lines.join("\n");
}