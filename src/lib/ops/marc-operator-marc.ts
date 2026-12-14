import {
  formatMarcOperatorContextForFacts,
  getMarcOperatorContext,
  patchMarcOperatorContext,
} from "@/lib/ops/marc-operator-context";
import type { OperatorContextPatch } from "@/lib/ops/marc-operator-intent";

export async function formatMarcOperatorContextReply(): Promise<string> {
  const ctx = await getMarcOperatorContext();
  const facts = formatMarcOperatorContextForFacts(ctx);
  if (!ctx.focus?.trim()) {
    return `${facts}\n\nSet one with: *save focus to diagnostics this month*.`;
  }
  return facts;
}

export async function applyMarcOperatorContextPatch(
  patch: OperatorContextPatch,
): Promise<string> {
  const completeOnFocus = Boolean(patch.focus?.trim());
  const ctx = await patchMarcOperatorContext({
    ...patch,
    onboardingComplete: completeOnFocus ? true : undefined,
  });
  const parts: string[] = ["Saved."];
  if (ctx.focus?.trim()) parts.push(`Focus: ${ctx.focus.trim()}`);
  if (ctx.neverSay?.trim()) parts.push(`Never say: ${ctx.neverSay.trim()}`);
  if (ctx.toneNotes?.trim()) parts.push(`Tone: ${ctx.toneNotes.trim()}`);
  return parts.join(" ");
}