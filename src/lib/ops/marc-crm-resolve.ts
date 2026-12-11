import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { pipelineStatuses, type PipelineStatus } from "@/lib/growth/types";
import {
  agencyProjectStatuses,
  type AgencyProjectStatus,
} from "@/lib/agency/types";

export type ResolvedOpportunity = {
  id: string;
  label: string;
  stage: PipelineStatus;
};

export type ResolvedProject = {
  id: string;
  label: string;
  status: AgencyProjectStatus;
};

export async function findOpportunityByHint(
  hint: string | null,
): Promise<ResolvedOpportunity | null> {
  if (!hint?.trim() || !isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();
  const pattern = `%${hint.trim().replace(/%/g, "")}%`;

  const rows = asRows<{ id: string; label: string; stage: string }>(
    await sql`
      SELECT
        o.id::text,
        COALESCE(
          NULLIF(TRIM(o.name), ''),
          NULLIF(TRIM(c.name), ''),
          NULLIF(TRIM(p.full_name), ''),
          'Opportunity'
        ) AS label,
        o.stage
      FROM crm_opportunities o
      LEFT JOIN crm_people p ON p.id = o.person_id
      LEFT JOIN crm_companies c ON c.id = o.company_id
      WHERE o.name ILIKE ${pattern}
        OR p.full_name ILIKE ${pattern}
        OR c.name ILIKE ${pattern}
      ORDER BY o.updated_at DESC
      LIMIT 1
    `,
  );
  const row = rows[0];
  if (!row) return null;
  const stage = pipelineStatuses.includes(row.stage as PipelineStatus)
    ? (row.stage as PipelineStatus)
    : "new";
  return { id: row.id, label: row.label, stage };
}

export async function findProjectByHint(hint: string | null): Promise<ResolvedProject | null> {
  if (!hint?.trim() || !isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();
  const pattern = `%${hint.trim().replace(/%/g, "")}%`;

  const rows = asRows<{ id: string; label: string; status: string }>(
    await sql`
      SELECT
        id::text,
        COALESCE(NULLIF(TRIM(client_name), ''), NULLIF(TRIM(title), ''), 'Project') AS label,
        status
      FROM agency_projects
      WHERE client_name ILIKE ${pattern}
        OR title ILIKE ${pattern}
      ORDER BY updated_at DESC
      LIMIT 1
    `,
  );
  const row = rows[0];
  if (!row) return null;
  const status = agencyProjectStatuses.includes(row.status as AgencyProjectStatus)
    ? (row.status as AgencyProjectStatus)
    : "active";
  return { id: row.id, label: row.label, status };
}

export function parseStageToken(fragment: string): PipelineStatus | null {
  const token = fragment.trim().toLowerCase().replace(/[.!?]+$/, "");
  if (pipelineStatuses.includes(token as PipelineStatus)) {
    return token as PipelineStatus;
  }
  if (/\b(engaged|replied|conversation)\b/.test(token)) return "replied";
  if (/\b(outreach|contacted)\b/.test(token)) return "outreach";
  if (/\b(qualified|reviewed)\b/.test(token)) return "reviewed";
  if (/\b(book|booked|meeting|diagnostic)\b/.test(token)) return "booked";
  if (/\b(won|signed|closed)\b/.test(token)) return "won";
  if (/\b(lost)\b/.test(token)) return "lost";
  if (/\b(disqualif|not a fit)\b/.test(token)) return "not_a_fit";
  if (/\bnew\b/.test(token)) return "new";
  return null;
}

export function parseMoveStageRequest(text: string): {
  hint: string | null;
  stage: PipelineStatus | null;
} {
  const cleaned = text.replace(/['']/g, "'").trim();
  const patterns = [
    /\bmove\s+(.+?)\s+to\s+(.+)$/i,
    /\bmark\s+(.+?)\s+as\s+(.+)$/i,
    /\bset\s+(.+?)\s+(?:deal\s+)?(?:stage\s+)?to\s+(.+)$/i,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(cleaned);
    if (!match?.[1] || !match[2]) continue;
    const hint = match[1].trim().replace(/\s+(deal|opportunity)$/i, "");
    const stage = parseStageToken(match[2]);
    if (hint && stage) return { hint, stage };
  }
  return { hint: null, stage: null };
}

export function parseProjectStatusRequest(text: string): {
  hint: string | null;
  status: AgencyProjectStatus | null;
} {
  const cleaned = text.replace(/['']/g, "'").trim();
  const match =
    /\b(?:set|mark)\s+(.+?)\s+project\s+(?:to|as)\s+(planned|active|blocked|delivered|archived)\b/i.exec(
      cleaned,
    );
  if (!match?.[1] || !match[2]) return { hint: null, status: null };
  const status = match[2].toLowerCase() as AgencyProjectStatus;
  if (!agencyProjectStatuses.includes(status)) return { hint: null, status: null };
  return { hint: match[1].trim(), status };
}

export function parseCompleteMilestoneHint(text: string): string | null {
  const cleaned = text.replace(/['']/g, "'").trim();
  const match =
    /\b(?:complete|finish|mark done)\s+(?:the\s+)?(?:next\s+)?milestone\s+(?:for|on)\s+(.+?)$/i.exec(
      cleaned,
    );
  return match?.[1]?.trim() ?? null;
}