import { addDays, isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import type { ContentCalendarPost } from "@/lib/content-calendar/types";

export function isExpiredContentPost(
  post: Pick<ContentCalendarPost, "scheduledOn" | "status">,
  todayIso: string,
): boolean {
  return post.status !== "published" && post.scheduledOn < todayIso;
}

export function daysOverdue(scheduledOn: string, todayIso: string): number {
  const a = parseIsoDay(scheduledOn);
  const b = parseIsoDay(todayIso);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function parseIsoDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return startOfDay(new Date(y, m - 1, d));
}

/** Default recycle target: today (republish ASAP). */
export function suggestRecycleDate(today: Date = new Date()): string {
  return isoDateLocal(startOfDay(today));
}

export function appendRecycleNote(existingNotes: string, fromDate: string, toDate: string): string {
  const line = `[recycled] Was scheduled ${fromDate}; moved to ${toDate}.`;
  const trimmed = existingNotes.trim();
  if (trimmed.includes("[recycled]")) return trimmed;
  return trimmed ? `${trimmed}\n\n${line}` : line;
}

export function expiredLookbackStart(today: Date, lookbackDays: number): string {
  const days = Math.min(365, Math.max(7, lookbackDays));
  return isoDateLocal(addDays(startOfDay(today), -days));
}