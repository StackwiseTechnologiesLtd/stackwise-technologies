import { addDays, isoDateLocal, parseIsoDay, startOfDay } from "@/lib/content-calendar/dates";
import type { ContentCalendarPost } from "@/lib/content-calendar/types";

/** Committed on the grid (not Prepared backlog). */
export function isMissedCommittedPost(
  post: Pick<ContentCalendarPost, "status">,
): boolean {
  return post.status === "scheduled" || post.status === "in_progress";
}

export function isMissedOnPublishDate(
  post: Pick<ContentCalendarPost, "scheduledOn" | "status">,
  todayIso: string,
): boolean {
  return isMissedCommittedPost(post) && post.scheduledOn < todayIso;
}

/** Past due but still committed (shows in Prepared backlog, not the grid). */
export function isExpiredContentPost(
  post: Pick<ContentCalendarPost, "scheduledOn" | "status">,
  todayIso: string,
): boolean {
  return isMissedOnPublishDate(post, todayIso);
}

/** Prepared scripts + missed committed slots. */
export function isBacklogInventoryPost(
  post: Pick<ContentCalendarPost, "scheduledOn" | "status">,
  todayIso: string,
): boolean {
  if (post.status === "draft") return true;
  return isMissedOnPublishDate(post, todayIso);
}

export function daysOverdue(scheduledOn: string, todayIso: string): number {
  const a = parseIsoDay(scheduledOn);
  const b = parseIsoDay(todayIso);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** Default recycle anchor: today — the oldest missed post moves here; others keep their spacing. */
export function suggestRecycleDate(today: Date = new Date()): string {
  return isoDateLocal(startOfDay(today));
}

/**
 * Shift missed posts forward so the earliest lands on `anchorIso`, preserving gaps between siblings.
 */
export function recycleScheduleDates(
  posts: Pick<ContentCalendarPost, "id" | "scheduledOn">[],
  anchorIso: string,
): Map<string, string> {
  const map = new Map<string, string>();
  if (posts.length === 0) return map;

  const sorted = [...posts].sort(
    (a, b) =>
      a.scheduledOn.localeCompare(b.scheduledOn) || a.id.localeCompare(b.id),
  );
  const shiftDays = daysOverdue(sorted[0].scheduledOn, anchorIso);

  for (const post of posts) {
    const next = isoDateLocal(addDays(parseIsoDay(post.scheduledOn), shiftDays));
    map.set(post.id, next);
  }
  return map;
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