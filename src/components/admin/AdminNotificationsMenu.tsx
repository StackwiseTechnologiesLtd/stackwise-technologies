"use client";

import { AdminNavIcon } from "@/components/admin/AdminNavIcon";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

type DigestPreview = {
  subject: string;
  preheader: string;
  displayDate: string;
  digestEnabled: boolean;
  stats: {
    dueToday: number;
    workToday: number;
    expired: number;
    upcoming: number;
    trending: number;
  };
  quickItems: Array<{
    kind: "due" | "expired";
    title: string;
    scheduledOn: string;
    thumbnailUrl?: string | null;
  }>;
  error?: string;
};

const EMPTY_DIGEST_STATS = {
  dueToday: 0,
  workToday: 0,
  expired: 0,
  upcoming: 0,
  trending: 0,
} as const;

function emptyDigestPreview(error?: string): DigestPreview {
  return {
    subject: "",
    preheader: "",
    displayDate: "",
    digestEnabled: false,
    stats: { ...EMPTY_DIGEST_STATS },
    quickItems: [],
    error,
  };
}

async function fetchDigestPreview(): Promise<DigestPreview> {
  try {
    const res = await fetch("/api/admin/content-calendar/digest-preview");
    const data = (await res.json()) as DigestPreview & { error?: string };
    if (!res.ok) return emptyDigestPreview(data.error ?? "Could not load");
    return data;
  } catch {
    return emptyDigestPreview("Could not load");
  }
}

export function AdminNotificationsMenu({ show }: { show: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<DigestPreview | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const active =
    pathname === "/admin/notifications" || pathname.startsWith("/admin/notifications/");

  const badgeCount =
    (preview?.stats.dueToday ?? 0) + (preview?.stats.expired ?? 0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPreview(await fetchDigestPreview());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!show) return;
    let cancelled = false;
    void fetchDigestPreview().then((data) => {
      if (!cancelled) setPreview(data);
    });
    return () => {
      cancelled = true;
    };
  }, [show]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!show) return null;

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        className={`relative inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          active || open
            ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_12%,var(--admin-surface))] text-foreground"
            : "border-[var(--admin-border)] text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
        }`}
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (next) void load();
            return next;
          });
        }}
      >
        <AdminNavIcon name="bell" className="size-[18px]" />
        {badgeCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+3.5rem)] z-50 max-h-[min(70dvh,24rem)] overflow-hidden rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+0.5rem)] sm:w-[min(100vw-2rem,22rem)] sm:max-h-none"
        >
          <div className="border-b border-[var(--admin-border)] px-3 py-2.5">
            <p className="text-sm font-semibold text-foreground">Notifications</p>
            <p className="text-xs text-muted">Today&apos;s publish brief · missed slots live in Prepared</p>
          </div>

          <div className="max-h-[min(70vh,24rem)] overflow-y-auto px-3 py-3">
            {loading ? (
              <p className="text-xs text-muted">Loading today&apos;s brief…</p>
            ) : preview?.error ? (
              <p className="text-xs text-red-600">{preview.error}</p>
            ) : preview ? (
              <>
                <p className="text-xs font-medium text-foreground">{preview.displayDate}</p>
                <p className="mt-0.5 text-[11px] text-muted">{preview.preheader}</p>
                {!preview.digestEnabled ? (
                  <p className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-900 dark:text-amber-100">
                    Daily email is off — turn it on in settings.
                  </p>
                ) : null}
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                  {(
                    [
                      ["Publish", preview.stats.dueToday, false],
                      ["Work", preview.stats.workToday, false],
                      ["Missed", preview.stats.expired, true],
                    ] as const
                  ).map(([label, n, backlogHint]) => (
                    <div
                      key={label}
                      className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-canvas)] px-1 py-1.5"
                      title={
                        backlogHint && n > 0
                          ? "Committed slots past their date — open Prepared backlog"
                          : undefined
                      }
                    >
                      <div className="text-sm font-semibold tabular-nums text-foreground">{n}</div>
                      <div className="text-[9px] uppercase tracking-wide text-muted">{label}</div>
                    </div>
                  ))}
                </div>
                {preview.stats.expired > 0 ? (
                  <p className="mt-2 text-[11px] text-muted">
                    <Link
                      href="/admin/content-calendar/backlog"
                      className="font-medium text-foreground underline-offset-2 hover:underline"
                      onClick={() => setOpen(false)}
                    >
                      Open Prepared backlog
                    </Link>{" "}
                    to reschedule missed rows (no bulk recycle required).
                  </p>
                ) : null}
                {preview.quickItems.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {preview.quickItems.map((item) => (
                      <li
                        key={`${item.kind}-${item.title}`}
                        className="flex gap-2 rounded-md border border-[var(--admin-border)] px-2 py-1.5 text-[11px]"
                      >
                        {item.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.thumbnailUrl}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-md border border-[var(--admin-border)] object-cover"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-foreground">{item.title}</span>
                          <span className="mt-0.5 block text-muted">
                            {item.kind === "expired" ? "In Prepared · missed · " : "Due · "}
                            {item.scheduledOn}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[11px] text-muted">Nothing urgent in today&apos;s brief.</p>
                )}
              </>
            ) : null}
          </div>

          <div className="flex flex-col gap-1 border-t border-[var(--admin-border)] p-2">
            <Link
              href="/admin/notifications#email-preview"
              role="menuitem"
              className="rounded-md px-2 py-2 text-left text-sm text-foreground hover:bg-[var(--admin-nav-hover)]"
              onClick={() => setOpen(false)}
            >
              Preview email
            </Link>
            <Link
              href="/admin/notifications"
              role="menuitem"
              className="rounded-md px-2 py-2 text-left text-sm text-foreground hover:bg-[var(--admin-nav-hover)]"
              onClick={() => setOpen(false)}
            >
              Notification settings
            </Link>
            <Link
              href="/admin/content-calendar/backlog"
              role="menuitem"
              className="rounded-md px-2 py-2 text-left text-sm text-foreground hover:bg-[var(--admin-nav-hover)]"
              onClick={() => setOpen(false)}
            >
              Prepared backlog
            </Link>
            <Link
              href="/admin/content-calendar"
              role="menuitem"
              className={`${ADMIN_BTN_SECONDARY} w-full justify-center text-center text-sm`}
              onClick={() => setOpen(false)}
            >
              Open calendar
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}