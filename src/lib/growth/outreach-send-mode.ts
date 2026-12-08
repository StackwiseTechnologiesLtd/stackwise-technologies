export type OutreachSendMode = "dry" | "immediate" | "approval";

/** Unset send flag asks before emailing. `0` drafts only. `immediate` sends with no ask. */
export function outreachSendMode(
  envValue: string | undefined,
  sendOption: boolean | undefined,
): OutreachSendMode {
  if (sendOption === false || envValue === "0") return "dry";
  if (envValue === "immediate") return "immediate";
  return "approval";
}
