import type { ContractEngagement, ContractStatus } from "@/lib/contracts/types";

/** Client has the agreement but has not accepted yet. */
export const CONTRACT_WAITING_ON_CLIENT: ContractStatus[] = ["SENT", "FEEDBACK_RECEIVED"];

export function isWaitingOnClient(status: ContractStatus): boolean {
  return CONTRACT_WAITING_ON_CLIENT.includes(status);
}

export function daysSinceMs(atMs: number | null, now = Date.now()): number | null {
  if (atMs == null || !Number.isFinite(atMs)) return null;
  const days = (now - atMs) / 86_400_000;
  return days < 0 ? 0 : Math.floor(days);
}

export function daysWaitingOnClient(
  engagement: Pick<ContractEngagement, "status" | "sentAt">,
  now = Date.now(),
): number | null {
  if (!isWaitingOnClient(engagement.status)) return null;
  return daysSinceMs(engagement.sentAt, now);
}

export function formatDaysWaitingLabel(days: number | null): string {
  if (days == null) return "—";
  if (days === 0) return "Sent today";
  if (days === 1) return "1 day";
  return `${days} days`;
}