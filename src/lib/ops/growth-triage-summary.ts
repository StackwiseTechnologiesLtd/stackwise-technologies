import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type TriageSample = {
  label: string;
  leadSource: string;
  score: number;
};

function sourceLabel(source: string): string {
  if (source === "huginn") return "Huginn";
  if (source === "firecrawl") return "Web discover";
  if (source === "serp_prospect") return "SERP prospect";
  if (source === "harvest") return "Harvest";
  if (source === "instagram") return "Instagram";
  if (source === "manual") return "Manual";
  if (source === "linkedin_jobs") return "LinkedIn Jobs";
  if (source === "freehire") return "freehire";
  return source;
}

export async function getGrowthTriageSamples(limit = 5): Promise<TriageSample[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const sql = getSql();
  const cap = Math.min(Math.max(limit, 1), 10);
  const rows = asRows<{
    label: string | null;
    lead_source: string | null;
    composite_score: number;
  }>(
    await sql`
      SELECT
        COALESCE(NULLIF(TRIM(full_name), ''), NULLIF(TRIM(company_name), ''), 'Lead') AS label,
        lead_source,
        composite_score
      FROM growth_leads
      WHERE pipeline_status IN ('new', 'reviewed')
      ORDER BY composite_score DESC, created_at DESC
      LIMIT ${cap}
    `,
  );
  return rows.map((row) => ({
    label: row.label ?? "Lead",
    leadSource: row.lead_source ?? "unknown",
    score: Number(row.composite_score) || 0,
  }));
}

export async function formatMarcGrowthTriageSummary(): Promise<string> {
  if (!isDatabaseConfigured()) {
    return "I can't reach the database for Growth triage right now.";
  }
  await ensureSchema();
  const sql = getSql();

  const countRows = asRows<{ count: string }>(
    await sql`
      SELECT COUNT(*)::text AS count FROM growth_leads
      WHERE pipeline_status IN ('new', 'reviewed')
    `,
  );
  const total = Number(countRows[0]?.count ?? 0);
  if (total === 0) {
    return "Growth inbox is clear — no leads in *new* or *reviewed*. Say discover or run outreach for fresh pipeline.";
  }

  const bySource = asRows<{ lead_source: string; count: string }>(
    await sql`
      SELECT COALESCE(lead_source, 'unknown') AS lead_source, COUNT(*)::text AS count
      FROM growth_leads
      WHERE pipeline_status IN ('new', 'reviewed')
      GROUP BY 1
      ORDER BY COUNT(*) DESC
      LIMIT 6
    `,
  );

  const samples = await getGrowthTriageSamples(5);
  const lines = [
    `*Growth triage* — ${total} lead${total === 1 ? "" : "s"} waiting (status new/reviewed).`,
    "Open /admin/growth/inbox to reply or promote; /admin/crm for qualified pipeline.",
  ];

  const mix = bySource
    .map((row) => `${sourceLabel(row.lead_source)} ${row.count}`)
    .join(", ");
  if (mix) lines.push(`Mix: ${mix}.`);

  if (samples.length > 0) {
    lines.push("", "Top fits:");
    for (const sample of samples) {
      lines.push(
        `• ${sample.label} — ${sourceLabel(sample.leadSource)}, ${sample.score}% fit`,
      );
    }
  }

  lines.push(
    "",
    "Say promote the top fit to CRM, promote top 3 to CRM, or promote <name> to CRM and draft outreach. Sends still wait on Approvals.",
  );
  return lines.join("\n").trim();
}

/** Short triage lines for the daily company brief. */
export async function triageBriefLines(): Promise<string[]> {
  const samples = await getGrowthTriageSamples(3);
  const lines: string[] = [];
  if (samples.length === 0) return lines;
  for (const sample of samples) {
    lines.push(
      `  – ${sample.label} (${sourceLabel(sample.leadSource)}, ${sample.score}% fit)`,
    );
  }
  lines.push("  → /admin/growth/inbox");
  return lines;
}