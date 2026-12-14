import { normalizeMarcText } from "@/lib/ops/marc-follow-up-intent";

export type OperatorContextPatch = {
  focus?: string | null;
  toneNotes?: string | null;
  neverSay?: string | null;
  notes?: string | null;
};

export function parseOperatorContextPatch(text: string): OperatorContextPatch | null {
  const raw = text.trim();
  const n = normalizeMarcText(raw);

  let match = raw.match(/\bsave focus (?:to|as)\s+(.+)$/i);
  if (match?.[1]) {
    return { focus: match[1].replace(/\.$/, "").trim() };
  }

  match = raw.match(/\b(?:marc )?focus(?:\s+is)?\s*:\s*(.+)$/i);
  if (match?.[1]) {
    return { focus: match[1].trim() };
  }

  match = raw.match(/\bnever say[:\s]+(.+)$/i);
  if (match?.[1]) {
    return { neverSay: match[1].trim() };
  }

  match = raw.match(/\btone(?:\s+notes?)?\s*:\s*(.+)$/i);
  if (match?.[1]) {
    return { toneNotes: match[1].trim() };
  }

  return null;
}

export function isOutreachFunnelPhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return /\b(outreach stats|outreach funnel|marc funnel|email funnel)\b/.test(n);
}

export function wantsOperatorContextStatus(text: string): boolean {
  const n = normalizeMarcText(text);
  return /\b(show|what is) (?:my )?marc focus\b/.test(n) || /\boperator focus\b/.test(n);
}