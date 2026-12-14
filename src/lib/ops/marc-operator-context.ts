import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

export type MarcOperatorContext = {
  focus: string | null;
  toneNotes: string | null;
  neverSay: string | null;
  notes: string | null;
  onboardingComplete: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
};

const DEFAULT_CONTEXT: MarcOperatorContext = {
  focus: null,
  toneNotes: null,
  neverSay: null,
  notes: null,
  onboardingComplete: false,
  updatedAt: null,
  updatedBy: null,
};

async function ready() {
  if (!isDatabaseConfigured()) return false;
  await ensureSchema();
  return true;
}

function mapRow(row: {
  focus: string | null;
  tone_notes: string | null;
  never_say: string | null;
  notes: string | null;
  onboarding_complete: boolean;
  updated_at: string;
  updated_by: string | null;
}): MarcOperatorContext {
  return {
    focus: row.focus,
    toneNotes: row.tone_notes,
    neverSay: row.never_say,
    notes: row.notes,
    onboardingComplete: row.onboarding_complete,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export async function getMarcOperatorContext(): Promise<MarcOperatorContext> {
  if (!(await ready())) return DEFAULT_CONTEXT;
  const sql = getSql();
  const rows = asRows<{
    focus: string | null;
    tone_notes: string | null;
    never_say: string | null;
    notes: string | null;
    onboarding_complete: boolean;
    updated_at: string;
    updated_by: string | null;
  }>(
    await sql`
      SELECT focus, tone_notes, never_say, notes, onboarding_complete, updated_at, updated_by
      FROM marc_operator_context
      WHERE id = 'default'
      LIMIT 1
    `,
  );
  const row = rows[0];
  if (!row) return DEFAULT_CONTEXT;
  return mapRow(row);
}

export async function patchMarcOperatorContext(
  patch: Partial<{
    focus: string | null;
    toneNotes: string | null;
    neverSay: string | null;
    notes: string | null;
    onboardingComplete: boolean;
  }>,
  updatedBy?: string | null,
): Promise<MarcOperatorContext> {
  if (!(await ready())) return DEFAULT_CONTEXT;
  const current = await getMarcOperatorContext();
  const next = {
    focus: patch.focus !== undefined ? patch.focus : current.focus,
    toneNotes: patch.toneNotes !== undefined ? patch.toneNotes : current.toneNotes,
    neverSay: patch.neverSay !== undefined ? patch.neverSay : current.neverSay,
    notes: patch.notes !== undefined ? patch.notes : current.notes,
    onboardingComplete:
      patch.onboardingComplete !== undefined
        ? patch.onboardingComplete
        : current.onboardingComplete,
  };
  const sql = getSql();
  const rows = asRows<{
    focus: string | null;
    tone_notes: string | null;
    never_say: string | null;
    notes: string | null;
    onboarding_complete: boolean;
    updated_at: string;
    updated_by: string | null;
  }>(
    await sql`
      INSERT INTO marc_operator_context (
        id, focus, tone_notes, never_say, notes, onboarding_complete, updated_by
      ) VALUES (
        'default',
        ${next.focus},
        ${next.toneNotes},
        ${next.neverSay},
        ${next.notes},
        ${next.onboardingComplete},
        ${updatedBy ?? null}
      )
      ON CONFLICT (id) DO UPDATE SET
        focus = EXCLUDED.focus,
        tone_notes = EXCLUDED.tone_notes,
        never_say = EXCLUDED.never_say,
        notes = EXCLUDED.notes,
        onboarding_complete = EXCLUDED.onboarding_complete,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW()
      RETURNING focus, tone_notes, never_say, notes, onboarding_complete, updated_at, updated_by
    `,
  );
  return mapRow(rows[0]!);
}

export function formatMarcOperatorContextForFacts(ctx: MarcOperatorContext): string {
  const parts: string[] = [];
  if (ctx.focus?.trim()) parts.push(`Operator focus: ${ctx.focus.trim()}`);
  if (ctx.toneNotes?.trim()) parts.push(`Tone: ${ctx.toneNotes.trim()}`);
  if (ctx.neverSay?.trim()) parts.push(`Never say: ${ctx.neverSay.trim()}`);
  if (ctx.notes?.trim()) parts.push(`Notes: ${ctx.notes.trim().slice(0, 240)}`);
  if (!ctx.onboardingComplete && !ctx.focus?.trim()) {
    parts.push(
      "Operator focus not set — if they share priorities (diagnostics vs fixed builds), suggest: save focus to …",
    );
  }
  return parts.length > 0 ? parts.join(" ") : "No operator focus saved yet.";
}

export async function tryCaptureFocusFromChat(text: string): Promise<boolean> {
  const trimmed = text.trim();
  if (trimmed.length < 12 || trimmed.length > 280) return false;
  const ctx = await getMarcOperatorContext();
  if (ctx.onboardingComplete && ctx.focus?.trim()) return false;
  if (
    !/\b(diagnostics?|fixed builds?|retainers?|outreach|harvest|revenue|pipeline|delivery)\b/i.test(
      trimmed,
    )
  ) {
    return false;
  }
  if (/\b(run outreach|approve|linkedin|instagram|check integrations)\b/i.test(trimmed)) {
    return false;
  }
  await patchMarcOperatorContext({
    focus: trimmed,
    onboardingComplete: true,
  });
  return true;
}