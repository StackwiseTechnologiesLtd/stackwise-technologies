import { normalizeMarcText } from "@/lib/ops/marc-follow-up-intent";

export function isLinkedInInboxPhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return (
    /\blinkedin\b/.test(n) &&
    /\b(inbox|messages?|notifications?|dms?|direct messages?)\b/.test(n) &&
    !/\bdraft\b/.test(n) &&
    !/\bsync\b/.test(n)
  );
}

export function isLinkedInStatusPhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return (
    /\blinkedin\b/.test(n) &&
    /\b(status|connected|session|sign-?in)\b/.test(n) &&
    !/\binbox\b/.test(n)
  );
}

export function isLinkedInSyncPhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return /\b(sync|refresh|pull)\b/.test(n) && /\blinkedin\b/.test(n);
}

export function isLinkedInQueuePhrase(text: string): boolean {
  const n = normalizeMarcText(text);
  return (
    /\b(queue|send|submit|approval)\b/.test(n) &&
    /\blinkedin\b/.test(n) &&
    /\b(reply|message|draft)\b/.test(n)
  );
}

export function parseLinkedInDraftHint(text: string): string | null {
  const n = normalizeMarcText(text);
  if (!/\blinkedin\b/.test(n) || !/\b(reply|message|dm)\b/.test(n)) return null;
  if (!/\bdraft\b/.test(n) && !/\breply\b/.test(n)) return null;

  const patterns = [
    /\breply to (.+?) on linkedin/,
    /\bdraft (?:a )?linkedin (?:reply|message) (?:to|for) (.+)/,
    /\blinkedin (?:reply|message) (?:to|for) (.+)/,
    /\bmessage (.+?) on linkedin/,
  ];
  for (const pattern of patterns) {
    const match = n.match(pattern);
    if (match?.[1]) return match[1].replace(/\.$/, "").trim();
  }
  if (/\bdraft linkedin reply\b/.test(n)) return "";
  return null;
}

export function parseLinkedInRevisionInstruction(text: string): string | null {
  const n = normalizeMarcText(text);
  if (/\b(linkedin draft|draft linkedin|linkedin reply)\b/.test(n)) {
    const stripped = text
      .replace(/^(marc[, ]*)?/i, "")
      .replace(/\b(revise|change|update|edit|tweak)\b/gi, "")
      .replace(/\b(the )?linkedin (draft|reply)\b/gi, "")
      .trim();
    if (stripped.length > 4) return stripped;
  }
  if (
    /\b(make it|shorter|longer|more casual|more formal|mention|add|remove|don't say|do not say)\b/.test(
      n,
    )
  ) {
    return text.trim();
  }
  return null;
}