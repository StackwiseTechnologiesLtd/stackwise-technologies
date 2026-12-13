import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { crmStageLabels } from "@/lib/crm/types";
import { pipelineStatuses, type PipelineStatus } from "@/lib/growth/types";

export const FUNNEL_WINDOWS = [30, 90] as const;
export type FunnelWindowDays = (typeof FUNNEL_WINDOWS)[number];

export type FunnelStageRow = {
  stage: PipelineStatus;
  label: string;
  activeCount: number;
  createdInWindow: number;
};

export type FunnelSourceRow = {
  source: string;
  count: number;
};

export type AgencyFunnelReport = {
  windowDays: FunnelWindowDays;
  activeTotal: number;
  stages: FunnelStageRow[];
  wonInWindow: number;
  sources: FunnelSourceRow[];
};

function parseWindowDays(value: string | null | undefined): FunnelWindowDays {
  const n = value ? Number.parseInt(value, 10) : 30;
  return n === 90 ? 90 : 30;
}

export function parseFunnelWindowParam(value: string | null | undefined): FunnelWindowDays {
  return parseWindowDays(value);
}

export async function getAgencyFunnelReport(
  windowDays: FunnelWindowDays = 30,
): Promise<AgencyFunnelReport | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();

  const activeRows = asRows<{ stage: string; count: string }>(
    await sql`
      SELECT stage, COUNT(*)::text AS count
      FROM crm_opportunities
      WHERE stage NOT IN ('lost', 'not_a_fit')
      GROUP BY stage
    `,
  );
  const activeMap = new Map(activeRows.map((r) => [r.stage, Number(r.count) || 0]));

  const createdRows =
    windowDays === 90
      ? asRows<{ stage: string; count: string }>(
          await sql`
            SELECT stage, COUNT(*)::text AS count
            FROM crm_opportunities
            WHERE created_at >= NOW() - INTERVAL '90 days'
              AND stage NOT IN ('lost', 'not_a_fit')
            GROUP BY stage
          `,
        )
      : asRows<{ stage: string; count: string }>(
          await sql`
            SELECT stage, COUNT(*)::text AS count
            FROM crm_opportunities
            WHERE created_at >= NOW() - INTERVAL '30 days'
              AND stage NOT IN ('lost', 'not_a_fit')
            GROUP BY stage
          `,
        );
  const createdMap = new Map(createdRows.map((r) => [r.stage, Number(r.count) || 0]));

  const stages: FunnelStageRow[] = pipelineStatuses
    .filter((s) => s !== "lost" && s !== "not_a_fit")
    .map((stage) => ({
      stage,
      label: crmStageLabels[stage],
      activeCount: activeMap.get(stage) ?? 0,
      createdInWindow: createdMap.get(stage) ?? 0,
    }));

  const activeTotal = stages.reduce((sum, row) => sum + row.activeCount, 0);

  const wonRows =
    windowDays === 90
      ? asRows<{ count: string }>(
          await sql`
            SELECT COUNT(*)::text AS count
            FROM crm_opportunities
            WHERE stage = 'won'
              AND updated_at >= NOW() - INTERVAL '90 days'
          `,
        )
      : asRows<{ count: string }>(
          await sql`
            SELECT COUNT(*)::text AS count
            FROM crm_opportunities
            WHERE stage = 'won'
              AND updated_at >= NOW() - INTERVAL '30 days'
          `,
        );
  const wonInWindow = Number(wonRows[0]?.count ?? 0);

  const sourceRows =
    windowDays === 90
      ? asRows<{ source: string; count: string }>(
          await sql`
            SELECT COALESCE(lead_source, 'unknown') AS source, COUNT(*)::text AS count
            FROM crm_opportunities
            WHERE created_at >= NOW() - INTERVAL '90 days'
              AND stage NOT IN ('lost', 'not_a_fit')
            GROUP BY COALESCE(lead_source, 'unknown')
            ORDER BY count DESC
          `,
        )
      : asRows<{ source: string; count: string }>(
          await sql`
            SELECT COALESCE(lead_source, 'unknown') AS source, COUNT(*)::text AS count
            FROM crm_opportunities
            WHERE created_at >= NOW() - INTERVAL '30 days'
              AND stage NOT IN ('lost', 'not_a_fit')
            GROUP BY COALESCE(lead_source, 'unknown')
            ORDER BY count DESC
          `,
        );

  return {
    windowDays,
    activeTotal,
    stages,
    wonInWindow,
    sources: sourceRows.map((r) => ({
      source: r.source,
      count: Number(r.count) || 0,
    })),
  };
}

export function funnelReportToCsv(report: AgencyFunnelReport): string {
  const lines: string[] = [
    `window_days,${report.windowDays}`,
    `active_total,${report.activeTotal}`,
    `won_in_window,${report.wonInWindow}`,
    "",
    "stage,label,active_count,created_in_window",
  ];
  for (const row of report.stages) {
    if (row.activeCount === 0 && row.createdInWindow === 0) continue;
    lines.push(
      `${row.stage},${csvCell(row.label)},${row.activeCount},${row.createdInWindow}`,
    );
  }
  lines.push("", "source,count");
  for (const row of report.sources) {
    lines.push(`${csvCell(row.source)},${row.count}`);
  }
  return lines.join("\n");
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function formatMarcFunnelSummary(windowDays: FunnelWindowDays = 30): Promise<string> {
  const report = await getAgencyFunnelReport(windowDays);
  if (!report) return "I can't load funnel data right now.";
  const createdSum = report.stages.reduce((sum, row) => sum + row.createdInWindow, 0);
  const lines = [
    `*Pipeline funnel* (${windowDays}d window)`,
    "",
    `• ${report.activeTotal} active opportunities`,
    `• ${createdSum} new in ${windowDays} days`,
    `• ${report.wonInWindow} won in ${windowDays} days`,
  ];
  const hot = report.stages.filter((r) => r.activeCount > 0 || r.createdInWindow > 0);
  if (hot.length > 0) {
    lines.push("", "*By stage* (active / new):");
    for (const row of hot) {
      lines.push(`• ${row.label}: ${row.activeCount} / ${row.createdInWindow}`);
    }
  }
  if (report.sources.length > 0) {
    const src = report.sources
      .slice(0, 4)
      .map((r) => `${r.source} ${r.count}`)
      .join(", ");
    lines.push("", `*New by source:* ${src}`);
  }
  lines.push("", "Full report: /admin/funnel");
  return lines.join("\n");
}