import type { ContentCalendarPostDetail } from "@/lib/content-calendar/types";

type CacheEntry = {
  posts: ContentCalendarPostDetail[];
  fetchedAt: number;
};

const store = new Map<string, CacheEntry>();

/** Keeps month navigations snappy without serving stale data for long. */
const FRESH_MS = 45_000;

function cacheKey(from: string, to: string, includePrepared: boolean) {
  return `${from}::${to}::${includePrepared ? "all" : "grid"}`;
}

export function readContentCalendarCache(
  from: string,
  to: string,
  includePrepared = false,
): ContentCalendarPostDetail[] | null {
  const hit = store.get(cacheKey(from, to, includePrepared));
  if (!hit) return null;
  if (Date.now() - hit.fetchedAt > FRESH_MS * 4) {
    store.delete(cacheKey(from, to, includePrepared));
    return null;
  }
  return hit.posts;
}

export function isContentCalendarCacheFresh(
  from: string,
  to: string,
  includePrepared = false,
): boolean {
  const hit = store.get(cacheKey(from, to, includePrepared));
  if (!hit) return false;
  return Date.now() - hit.fetchedAt < FRESH_MS;
}

export function primeContentCalendarCache(
  from: string,
  to: string,
  posts: ContentCalendarPostDetail[],
  includePrepared = false,
) {
  store.set(cacheKey(from, to, includePrepared), { posts, fetchedAt: Date.now() });
}

export function invalidateContentCalendarCache(from?: string, to?: string) {
  if (from && to) {
    for (const includePrepared of [false, true]) {
      store.delete(cacheKey(from, to, includePrepared));
    }
    return;
  }
  store.clear();
}

export async function fetchContentCalendarRange(
  from: string,
  to: string,
  options?: { force?: boolean; includePrepared?: boolean },
): Promise<ContentCalendarPostDetail[]> {
  const includePrepared = options?.includePrepared === true;
  if (!options?.force) {
    const fresh = readContentCalendarCache(from, to, includePrepared);
    if (fresh && isContentCalendarCacheFresh(from, to, includePrepared)) return fresh;
  }

  const q = new URLSearchParams({ from, to });
  if (includePrepared) q.set("includePrepared", "1");
  const res = await fetch(`/api/admin/content-calendar?${q}`, {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Could not load calendar");
  const data = (await res.json()) as { posts: ContentCalendarPostDetail[] };
  primeContentCalendarCache(from, to, data.posts, includePrepared);
  return data.posts;
}

/** Warm adjacent ranges while viewing a month/week. */
export function prefetchContentCalendarRange(
  from: string,
  to: string,
  includePrepared = false,
) {
  if (isContentCalendarCacheFresh(from, to, includePrepared)) return;
  void fetchContentCalendarRange(from, to, { includePrepared }).catch(() => undefined);
}