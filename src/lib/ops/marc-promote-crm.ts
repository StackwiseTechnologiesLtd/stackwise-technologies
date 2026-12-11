import { promoteGrowthLeadToCrm } from "@/lib/crm/repository";
import { crmStageLabels } from "@/lib/crm/types";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type PromoteTarget = { id: string; label: string; score: number };

export type PromoteRequest = {
  hint: string | null;
  count: number;
  draftOutreach: boolean;
};

export async function findTriagePromoteTargets(
  hint: string | null,
  limit: number,
): Promise<PromoteTarget[]> {
  if (!isDatabaseConfigured()) return [];
  await ensureSchema();
  const sql = getSql();
  const trimmed = hint?.trim();
  const capped = Math.min(5, Math.max(1, limit));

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
        LIMIT ${capped}
      `,
    );
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      score: Number(row.composite_score) || 0,
    }));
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
  if (!row) return [];
  return [{ id: row.id, label: row.label, score: Number(row.composite_score) || 0 }];
}

/** @deprecated use findTriagePromoteTargets */
export async function findTriagePromoteTarget(
  hint: string | null,
): Promise<PromoteTarget | null> {
  const targets = await findTriagePromoteTargets(hint, 1);
  return targets[0] ?? null;
}

export function promoteHintFromText(text: string): string | null {
  const normalized = text
    .replace(/['']/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (/\bpromote\s+(?:the\s+)?top\s+\d+\b/i.test(normalized)) return "top";

  const top = /\bpromote\s+(?:the\s+)?(top|best)(?:\s+fit)?(?:\s+lead)?\s*(?:to\s+crm)?/i.exec(
    normalized,
  );
  if (top) return "top";

  const named = /\bpromote\s+(.+?)\s+to\s+crm\b/i.exec(normalized);
  if (named?.[1]) {
    const fragment = named[1].trim();
    if (!/^\d+$/.test(fragment)) return fragment;
  }

  const short = /\bpromote\s+(.+?)\s+to\s+(?:the\s+)?pipeline\b/i.exec(normalized);
  if (short?.[1]) return short[1].trim();

  if (/\bpromote\s+(?:this|that)\s+lead\s+to\s+crm\b/i.test(normalized)) return "top";

  return null;
}

export function parsePromoteRequest(text: string): PromoteRequest {
  const normalized = text
    .replace(/['']/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const draftOutreach =
    /\b(draft\s+(outreach|email)|run\s+outreach|and\s+draft|and\s+outreach)\b/.test(normalized);

  let count = 1;
  const topN = /\btop\s+(\d+)\b/.exec(normalized);
  if (topN) count = Math.min(5, Math.max(1, parseInt(topN[1], 10)));

  let hint = promoteHintFromText(text);
  if ((topN || count > 1) && !hint) hint = "top";

  return { hint, count, draftOutreach };
}

export type MarcPromoteResult = { text: string; leadIds: string[] };

export async function marcPromoteLeadsToCrm(opts: {
  hint: string | null;
  count: number;
}): Promise<MarcPromoteResult> {
  const targets = await findTriagePromoteTargets(opts.hint, opts.count);
  if (targets.length === 0) {
    return {
      text: "I couldn't find a triage lead matching that. Say promote the top fit to CRM, promote top 3 to CRM, or promote Acme to CRM.",
      leadIds: [],
    };
  }

  const bullets: string[] = [];
  const leadIds: string[] = [];

  for (const target of targets) {
    try {
      const detail = await promoteGrowthLeadToCrm(target.id, { force: true });
      leadIds.push(target.id);
      const stage = crmStageLabels[detail.opportunity.stage] ?? detail.opportunity.stage;
      bullets.push(`• *${detail.person.fullName}* (${target.score}% fit) — ${stage}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Promote failed";
      if (message.includes("Growth lead not found")) {
        bullets.push(`• Skipped *${target.label}* — no longer in Growth.`);
      } else {
        bullets.push(`• Couldn't promote *${target.label}*: ${message}`);
      }
    }
  }

  if (leadIds.length === 0) {
    return {
      text: bullets.length
        ? ["Nothing was promoted:", ...bullets].join("\n")
        : "I couldn't promote any of those leads.",
      leadIds: [],
    };
  }

  const header =
    leadIds.length === 1
      ? `Promoted ${bullets[0]?.replace(/^•\s*/, "") ?? "one lead"}.`
      : `Promoted ${leadIds.length} leads to CRM:`;

  const footer = "Open /admin/crm to work the cards.";
  const text =
    leadIds.length === 1
      ? [header, footer].join("\n")
      : [header, ...bullets, footer].join("\n");

  return { text, leadIds };
}

export async function marcPromoteLeadToCrm(hint: string | null): Promise<string> {
  const { text } = await marcPromoteLeadsToCrm({ hint, count: 1 });
  return text;
}