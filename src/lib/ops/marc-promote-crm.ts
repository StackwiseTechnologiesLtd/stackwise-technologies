import { promoteGrowthLeadToCrm } from "@/lib/crm/repository";
import { crmStageLabels } from "@/lib/crm/types";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type PromoteTarget = { id: string; label: string; score: number };

export async function findTriagePromoteTarget(
  hint: string | null,
): Promise<PromoteTarget | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const sql = getSql();
  const trimmed = hint?.trim();

  if (!trimmed || trimmed === "top" || trimmed === "best") {
    const rows = asRows<{ id: string; label: string; composite_score: number }>(
      await sql`
        SELECT
          id::text,
          COALESCE(NULLIF(TRIM(full_name), ''), NULLIF(TRIM(company_name), ''), 'Lead') AS label,
          composite_score
        FROM growth_leads
        WHERE pipeline_status IN ('new', 'reviewed')
        ORDER BY composite_score DESC, created_at DESC
        LIMIT 1
      `,
    );
    const row = rows[0];
    if (!row) return null;
    return { id: row.id, label: row.label, score: Number(row.composite_score) || 0 };
  }

  const pattern = `%${trimmed.replace(/%/g, "")}%`;
  const rows = asRows<{ id: string; label: string; composite_score: number }>(
    await sql`
      SELECT
        id::text,
        COALESCE(NULLIF(TRIM(full_name), ''), NULLIF(TRIM(company_name), ''), 'Lead') AS label,
        composite_score
      FROM growth_leads
      WHERE pipeline_status IN ('new', 'reviewed')
        AND (
          full_name ILIKE ${pattern}
          OR company_name ILIKE ${pattern}
        )
      ORDER BY composite_score DESC, created_at DESC
      LIMIT 1
    `,
  );
  const row = rows[0];
  if (!row) return null;
  return { id: row.id, label: row.label, score: Number(row.composite_score) || 0 };
}

export function promoteHintFromText(text: string): string | null {
  const normalized = text
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  const top = /\bpromote\s+(?:the\s+)?(top|best)(?:\s+fit)?(?:\s+lead)?\s*(?:to\s+crm)?/i.exec(
    normalized,
  );
  if (top) return "top";

  const named = /\bpromote\s+(.+?)\s+to\s+crm\b/i.exec(normalized);
  if (named?.[1]) return named[1].trim();

  const short = /\bpromote\s+(.+?)\s+to\s+(?:the\s+)?pipeline\b/i.exec(normalized);
  if (short?.[1]) return short[1].trim();

  if (/\bpromote\s+(?:this|that)\s+lead\s+to\s+crm\b/i.test(normalized)) return "top";

  return null;
}

export async function marcPromoteLeadToCrm(hint: string | null): Promise<string> {
  const target = await findTriagePromoteTarget(hint);
  if (!target) {
    return "I couldn't find a triage lead matching that. Say promote the top fit to CRM, or promote Acme to CRM.";
  }

  try {
    const detail = await promoteGrowthLeadToCrm(target.id, { force: true });
    const stage = crmStageLabels[detail.opportunity.stage] ?? detail.opportunity.stage;
    return [
      `Promoted *${detail.person.fullName}* (${target.score}% fit) to CRM.`,
      `Stage: ${stage}. Open /admin/crm to work the card.`,
    ].join("\n");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Promote failed";
    if (message.includes("Growth lead not found")) {
      return "That lead disappeared from Growth. Refresh inbox and try again.";
    }
    return `I couldn't promote *${target.label}*. ${message}`;
  }
}