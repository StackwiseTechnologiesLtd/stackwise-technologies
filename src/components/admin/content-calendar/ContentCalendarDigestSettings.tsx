"use client";

import type { ContentCalendarDigestPrefs } from "@/lib/content-calendar/digest-prefs-repository";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useCallback, useState } from "react";

export function ContentCalendarDigestSettings({
  variant = "embedded",
}: {
  variant?: "embedded" | "page";
}) {
  const [prefs, setPrefs] = useState<ContentCalendarDigestPrefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/content-calendar/digest-settings");
      const data = (await res.json()) as { prefs?: ContentCalendarDigestPrefs; error?: string };
      if (!res.ok) {
        const err = data.error ?? "Failed to load";
        throw new Error(err);
      }
      setPrefs(data.prefs ?? null);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function patch(partial: Partial<ContentCalendarDigestPrefs>) {
    if (!prefs) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/content-calendar/digest-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dailyDigestEnabled: partial.dailyDigestEnabled ?? prefs.dailyDigestEnabled,
          includeLinkedin: partial.includeLinkedin ?? prefs.includeLinkedin,
          includeX: partial.includeX ?? prefs.includeX,
          includeTrendingX: partial.includeTrendingX ?? prefs.includeTrendingX,
          includeExpiredRecycle: partial.includeExpiredRecycle ?? prefs.includeExpiredRecycle,
          lookAheadDays: partial.lookAheadDays ?? prefs.lookAheadDays,
          expiredLookbackDays: partial.expiredLookbackDays ?? prefs.expiredLookbackDays,
        }),
      });
      const data = (await res.json()) as { prefs?: ContentCalendarDigestPrefs; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setPrefs(data.prefs ?? null);
      setMessage("Saved");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const sectionClass =
    variant === "page" ? "content-cal-digest-settings content-cal-digest-settings--page" : "content-cal-digest-settings";

  if (loading) {
    return (
      <section id="digest-settings" className={sectionClass}>
        <p className="text-sm text-muted">Loading notification settings…</p>
      </section>
    );
  }

  if (!prefs) {
    return (
      <section id="digest-settings" className={sectionClass}>
        <p className="text-sm text-red-600">{message ?? "Could not load settings."}</p>
        {message?.includes("db:migrate") ? (
          <p className="mt-2 text-xs text-muted">
            Or ask an owner to run <code className="text-foreground">npm run db:migrate:prod</code> on the
            server.
          </p>
        ) : null}
      </section>
    );
  }

  return (
    <section id="digest-settings" className={sectionClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">
            {variant === "page" ? "Content calendar email" : "Daily email brief"}
          </h2>
          <p className="mt-1 max-w-xl text-xs text-muted">
            Morning digest with what to publish today, what to work on, upcoming schedule, missed posts to
            recycle, and X harvest angles when available.
          </p>
        </div>
        {message ? (
          <span className="text-xs text-muted" aria-live="polite">
            {message}
          </span>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="content-cal-digest-toggle">
          <input
            type="checkbox"
            checked={prefs.dailyDigestEnabled}
            disabled={saving}
            onChange={(e) => void patch({ dailyDigestEnabled: e.target.checked })}
          />
          <span>Send daily digest email</span>
        </label>
        <label className="content-cal-digest-toggle">
          <input
            type="checkbox"
            checked={prefs.includeLinkedin}
            disabled={saving || !prefs.dailyDigestEnabled}
            onChange={(e) => void patch({ includeLinkedin: e.target.checked })}
          />
          <span>Include LinkedIn posts</span>
        </label>
        <label className="content-cal-digest-toggle">
          <input
            type="checkbox"
            checked={prefs.includeX}
            disabled={saving || !prefs.dailyDigestEnabled}
            onChange={(e) => void patch({ includeX: e.target.checked })}
          />
          <span>Include X posts</span>
        </label>
        <label className="content-cal-digest-toggle">
          <input
            type="checkbox"
            checked={prefs.includeTrendingX}
            disabled={saving || !prefs.dailyDigestEnabled}
            onChange={(e) => void patch({ includeTrendingX: e.target.checked })}
          />
          <span>Include X harvest / trending angles</span>
        </label>
        <label className="content-cal-digest-toggle">
          <input
            type="checkbox"
            checked={prefs.includeExpiredRecycle}
            disabled={saving || !prefs.dailyDigestEnabled}
            onChange={(e) => void patch({ includeExpiredRecycle: e.target.checked })}
          />
          <span>Include missed posts to recycle</span>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-foreground">
          <span>Upcoming days in email</span>
          <select
            className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 py-1 text-xs"
            value={prefs.lookAheadDays}
            disabled={saving || !prefs.dailyDigestEnabled}
            onChange={(e) => void patch({ lookAheadDays: Number(e.target.value) })}
          >
            {[3, 5, 7, 10, 14].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs text-foreground">
          <span>Missed lookback (days)</span>
          <select
            className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 py-1 text-xs"
            value={prefs.expiredLookbackDays}
            disabled={saving || !prefs.dailyDigestEnabled || !prefs.includeExpiredRecycle}
            onChange={(e) => void patch({ expiredLookbackDays: Number(e.target.value) })}
          >
            {[30, 45, 60, 90, 120].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={ADMIN_BTN_SECONDARY}
          disabled={saving}
          onClick={() => void load()}
        >
          Refresh
        </button>
      </div>
    </section>
  );
}