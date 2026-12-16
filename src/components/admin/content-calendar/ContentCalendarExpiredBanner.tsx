"use client";

import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import type { ContentCalendarPost } from "@/lib/content-calendar/types";
import { invalidateContentCalendarCache } from "@/lib/content-calendar/client-cache";
import { useCallback, useState } from "react";
import { useDeferredEffect } from "@/lib/use-deferred-effect";

export function ContentCalendarExpiredBanner({ onRecycled }: { onRecycled?: () => void }) {
  const [posts, setPosts] = useState<ContentCalendarPost[]>([]);
  const [recycleTo, setRecycleTo] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content-calendar/expired?lookback=60");
      const data = (await res.json()) as {
        posts?: ContentCalendarPost[];
        recycleTo?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Failed to load");
      setPosts(data.posts ?? []);
      setRecycleTo(data.recycleTo ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function recycleAll() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content-calendar/recycle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allExpired: true, lookback: 60, scheduledOn: recycleTo || undefined }),
      });
      const data = (await res.json()) as { updated?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Recycle failed");
      invalidateContentCalendarCache();
      await load();
      onRecycled?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Recycle failed");
    } finally {
      setBusy(false);
    }
  }

  if (loading || posts.length === 0) return null;

  return (
    <div className="content-cal-expired-banner" role="status">
      <p className="text-sm font-medium text-foreground">
        {posts.length} committed slot{posts.length === 1 ? "" : "s"} missed their publish date —
        reschedule or open from the grid.
      </p>
      <p className="mt-1 text-xs text-muted">
        Oldest: {posts[0]?.scheduledOn}
        {posts[0]?.title ? ` · ${posts[0].title}` : ""}
      </p>
      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={ADMIN_BTN_PRIMARY}
          disabled={busy}
          onClick={() => void recycleAll()}
        >
          {busy
            ? "Rescheduling…"
            : `Reschedule missed from ${recycleTo || "today"} (keeps spacing)`}
        </button>
        <button type="button" className={ADMIN_BTN_SECONDARY} disabled={busy} onClick={() => void load()}>
          Refresh
        </button>
      </div>
    </div>
  );
}