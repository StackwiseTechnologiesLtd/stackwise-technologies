"use client";

import { ADMIN_PANEL_PAD } from "@/lib/ui/admin";
import { useState } from "react";

export type StatusDayState = "operational" | "degraded" | "maintenance";

export type SystemStatusSeries = {
  id: string;
  name: string;
  /** Shown on the right, e.g. 99.94 */
  uptimePercent: number;
  /** Oldest day first — typically 60 entries */
  history: StatusDayState[];
  /** Row header dot; defaults to last day in `history` */
  indicatorStatus?: StatusDayState;
};

export type SystemStatusCardProps = {
  title?: string;
  overallStatus?: StatusDayState;
  periodLabel?: string;
  updatedLabel?: string;
  services: SystemStatusSeries[];
  className?: string;
};

const STATUS_LABEL: Record<StatusDayState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  maintenance: "Maintenance",
};

const STATUS_BAR: Record<StatusDayState, string> = {
  operational: "#22c55e",
  degraded: "#f97316",
  maintenance: "#eab308",
};

const STATUS_DOT: Record<StatusDayState, string> = {
  operational: "bg-emerald-500",
  degraded: "bg-orange-500",
  maintenance: "bg-yellow-400",
};

const STATUS_BADGE: Record<StatusDayState, string> = {
  operational: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  degraded: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  maintenance: "bg-yellow-400/15 text-yellow-800 dark:text-yellow-300",
};

function formatUptime(n: number): string {
  if (n >= 100) return "100% uptime";
  return `${n.toFixed(n >= 99.9 ? 2 : 1)}% uptime`;
}

function indicatorFor(series: SystemStatusSeries): StatusDayState {
  if (series.indicatorStatus) return series.indicatorStatus;
  const last = series.history[series.history.length - 1];
  return last ?? "operational";
}

function dayHoverLabel(index: number, total: number, state: StatusDayState): string {
  const daysAgo = total - 1 - index;
  const when =
    daysAgo === 0 ? "Today" : daysAgo === 1 ? "Yesterday" : `${daysAgo} days ago`;
  return `${when} · ${STATUS_LABEL[state]}`;
}

export function SystemStatusCard({
  title = "System status",
  overallStatus = "operational",
  periodLabel = "Last 60 days",
  updatedLabel = "updated 2 min ago",
  services,
  className = "",
}: SystemStatusCardProps) {
  return (
    <article className={`${ADMIN_PANEL_PAD} ${className}`.trim()}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">{title}</h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[overallStatus]}`}
            >
              <span className={`size-1.5 rounded-full ${STATUS_DOT[overallStatus]}`} aria-hidden />
              {STATUS_LABEL[overallStatus]}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {periodLabel}
            <span aria-hidden> · </span>
            {updatedLabel}
          </p>
        </div>
      </header>

      <ul className="mt-6 space-y-6">
        {services.map((series) => (
          <li key={series.id}>
            <StatusRow series={series} />
          </li>
        ))}
      </ul>

      <footer className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--admin-border)] pt-4 text-xs text-muted">
        {(["operational", "degraded", "maintenance"] as const).map((state) => (
          <span key={state} className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-[3px]"
              style={{ backgroundColor: STATUS_BAR[state] }}
              aria-hidden
            />
            {STATUS_LABEL[state]}
          </span>
        ))}
      </footer>
    </article>
  );
}

function StatusRow({ series }: { series: SystemStatusSeries }) {
  const dot = indicatorFor(series);
  const n = series.history.length;
  const [hovered, setHovered] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const activeIndex = hovered ?? focusIndex;

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-3 text-sm">
        <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
          <span className={`size-2 shrink-0 rounded-full ${STATUS_DOT[dot]}`} aria-hidden />
          <span className="truncate">{series.name}</span>
        </span>
        <span className="shrink-0 tabular-nums text-muted">{formatUptime(series.uptimePercent)}</span>
      </div>
      <div className="relative">
        {activeIndex !== null && series.history[activeIndex] ? (
          <div
            className="pointer-events-none absolute -top-7 z-10 -translate-x-1/2"
            style={{ left: `${((activeIndex + 0.5) / n) * 100}%` }}
            aria-hidden
          >
            <span className="whitespace-nowrap rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-2 py-0.5 text-[11px] font-medium text-foreground shadow-sm">
              {dayHoverLabel(activeIndex, n, series.history[activeIndex]!)}
            </span>
          </div>
        ) : null}
        <div
          className="flex h-9 items-end gap-px sm:gap-0.5"
          role="group"
          aria-label={`${series.name} daily status, ${n} days`}
          onMouseLeave={() => setHovered(null)}
        >
        {series.history.map((state, i) => {
          const active = activeIndex === i;
          const dim = activeIndex !== null && !active;
          return (
            <button
              key={i}
              type="button"
              className="min-h-[44px] min-w-0 flex-1 cursor-pointer rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--admin-focus)]"
              style={{ height: "2.25rem" }}
              aria-label={dayHoverLabel(i, n, state)}
              title={dayHoverLabel(i, n, state)}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setFocusIndex(i)}
              onBlur={() => setFocusIndex(null)}
            >
              <span
                className="block w-full rounded-full transition-[height,opacity,box-shadow] duration-150"
                style={{
                  height: active ? "100%" : "88%",
                  backgroundColor: STATUS_BAR[state],
                  opacity: dim ? 0.28 : 1,
                  boxShadow: active
                    ? `0 0 0 1px ${STATUS_BAR[state]}, 0 2px 6px color-mix(in srgb, ${STATUS_BAR[state]} 35%, transparent)`
                    : undefined,
                }}
              />
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
}