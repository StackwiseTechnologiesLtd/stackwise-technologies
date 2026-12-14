import { normalizeMarcText } from "@/lib/ops/marc-follow-up-intent";

export function isCalComStatusPhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return (
    /\b(cal\.?com|cal com)\b/.test(n) &&
    /\b(status|connected|configured|health)\b/.test(n)
  );
}

export function isCalComSlotsPhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return (
    /\b(next slots?|available slots?|when can (we|i) book|scheduling slots?|openings?)\b/.test(
      n,
    ) ||
    (/\b(cal\.?com|cal com)\b/.test(n) && /\b(slots?|availability)\b/.test(n))
  );
}