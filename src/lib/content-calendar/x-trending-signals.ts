import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type XContentTrendSignal = {
  id: string;
  bodyPreview: string;
  sourceUrl: string | null;
  authorHandle: string | null;
  compositeScore: number;
  ingestedAt: string;
};

type SignalRow = {
  signal_id: string;
  body_text: string;
  source_url: string | null;
  author_handle: string | null;
  composite_score: number;
  ingested_at: string;
};

export async function listRecentXHarvestSignals(options?: {
  limit?: number;
  sinceHours?: number;
}): Promise<XContentTrendSignal[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const sql = getSql();
  const limit = options?.limit ?? 8;
  const sinceHours = options?.sinceHours ?? 72;

  const rows = asRows<SignalRow>(
    await sql`
      SELECT
        s.id AS signal_id,
        s.body_text,
        s.source_url,
        s.author_handle,
        l.composite_score,
        COALESCE(s.posted_at, s.ingested_at) AS ingested_at
      FROM growth_leads l
      INNER JOIN growth_signals s ON s.id = l.signal_id
      WHERE l.platform = 'x'
        AND COALESCE(s.posted_at, s.ingested_at) >= NOW() - (${sinceHours}::int * INTERVAL '1 hour')
      ORDER BY l.composite_score DESC, COALESCE(s.posted_at, s.ingested_at) DESC
      LIMIT ${limit}
    `,
  );

  return rows.map((row) => ({
    id: row.signal_id,
    bodyPreview: truncate(row.body_text, 220),
    sourceUrl: row.source_url,
    authorHandle: row.author_handle,
    compositeScore: row.composite_score,
    ingestedAt: row.ingested_at,
  }));
}

function truncate(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}