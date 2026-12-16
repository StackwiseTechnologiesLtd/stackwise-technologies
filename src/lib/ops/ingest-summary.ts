import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import type { LeadSource } from "@/lib/growth/types";

export type IngestEventRow = {
  leadSource: string;
  eventType: string;
  detail: string | null;
  createdAt: string;
};

const INGEST_SOURCES = [
  "huginn",
  "freehire",
  "linkedin_jobs",
  "manual",
  "harvest",
  "firecrawl",
  "serp_prospect",
] as const;

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 16);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

export async function listRecentIngestEvents(
  limit = 8,
  source?: LeadSource | null,
): Promise<IngestEventRow[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const sql = getSql();
  const cap = Math.min(Math.max(limit, 1), 20);

  if (source) {
    const rows = asRows<{
      lead_source: string;
      event_type: string;
      detail: string | null;
      created_at: string;
    }>(
      await sql`
        SELECT lead_source, event_type, detail, created_at::text
        FROM integration_events
        WHERE lead_source = ${source}
        ORDER BY created_at DESC
        LIMIT ${cap}
      `,
    );
    return rows.map((row) => ({
      leadSource: row.lead_source,
      eventType: row.event_type,
      detail: row.detail,
      createdAt: row.created_at,
    }));
  }

  const rows = asRows<{
    lead_source: string;
    event_type: string;
    detail: string | null;
    created_at: string;
  }>(
    await sql`
      SELECT lead_source, event_type, detail, created_at::text
      FROM integration_events
      WHERE lead_source = ANY(${[...INGEST_SOURCES]}::text[])
      ORDER BY created_at DESC
      LIMIT ${cap}
    `,
  );
  return rows.map((row) => ({
    leadSource: row.lead_source,
    eventType: row.event_type,
    detail: row.detail,
    createdAt: row.created_at,
  }));
}

function labelForSource(source: string): string {
  if (source === "huginn") return "Huginn";
  if (source === "freehire") return "freehire";
  if (source === "linkedin_jobs") return "LinkedIn Jobs";
  if (source === "harvest") return "Harvest";
  if (source === "firecrawl") return "Web discover";
  if (source === "serp_prospect") return "SERP prospect";
  if (source === "manual") return "Manual capture";
  return source;
}

export async function formatMarcIngestSummary(
  source?: LeadSource | null,
): Promise<string> {
  const events = await listRecentIngestEvents(8, source);
  if (events.length === 0) {
    const which = source ? labelForSource(source) : "the ingest fabric";
    return `No recent events from ${which} in the log. If you expected something, check the webhook or run an ingest smoke.`;
  }

  const title = source
    ? `*Recent ${labelForSource(source)} ingests*`
    : "*Recent integration ingests*";
  const lines = [title];
  for (const event of events) {
    const bit = event.detail?.trim() || event.eventType.replace(/_/g, " ");
    const src =
      source != null ? "" : `${labelForSource(event.leadSource)} · `;
    lines.push(`• ${src}${bit} (${formatWhen(event.createdAt)})`);
  }
  lines.push("", "These are reads only — nothing new sends until you approve outreach.");
  return lines.join("\n").trim();
}