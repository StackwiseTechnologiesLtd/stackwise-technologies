/** Shared follow-up phrase detection (Slack + admin Marc). */
export function normalizeMarcText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function mentionsFollowUp(normalized: string): boolean {
  return /\bfollow(?:-| )?ups?\b/.test(normalized);
}

export function isFollowUpSendPhrase(text: string): boolean {
  const normalized = normalizeMarcText(text);
  if (!mentionsFollowUp(normalized)) return false;
  return /\b(approve|send|bump|ship|queue|draft|run|let'?s|lets)\b/.test(normalized);
}

export function isFollowUpListPhrase(text: string): boolean {
  const normalized = normalizeMarcText(text);
  return mentionsFollowUp(normalized) && !isFollowUpSendPhrase(text);
}