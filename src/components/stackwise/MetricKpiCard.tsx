"use client";

import { ADMIN_BTN_GHOST } from "@/lib/ui/admin";
import type { ReactNode } from "react";

export type MetricKpiIcon = "revenue" | "wallet" | "retention" | "customers";

export type MetricKpiCardProps = {
  label: string;
  value: string;
  /** 0–1 — share of tick bar filled with `accentColor` */
  progress: number;
  accentColor: string;
  deltaPercent: number;
  deltaLabel?: string;
  icon?: MetricKpiIcon;
  menuLabel?: string;
  onMenu?: () => void;
  className?: string;
};

const TICKS = 52;

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export function MetricKpiCard({
  label,
  value,
  progress,
  accentColor,
  deltaPercent,
  deltaLabel = "vs. prior period",
  icon = "revenue",
  menuLabel = "Metric options",
  onMenu,
  className = "",
}: MetricKpiCardProps) {
  const filled = Math.round(clamp01(progress) * TICKS);
  const up = deltaPercent >= 0;

  return (
    <article
      className={`flex min-w-0 flex-col rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[var(--admin-panel-inset)] sm:p-5 ${className}`}
    >
      <header className="flex items-start gap-2">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--admin-canvas)] text-muted">
          <MetricIcon name={icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-muted">{label}</p>
        </div>
        <button
          type="button"
          className={`${ADMIN_BTN_GHOST} -mr-1 size-8 shrink-0 p-0 text-muted`}
          aria-label={menuLabel}
          onClick={onMenu}
        >
          <KebabIcon />
        </button>
      </header>

      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-[1.65rem]">
        {value}
      </p>

      <TickProgress filled={filled} accentColor={accentColor} className="mt-4" />

      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
        <span
          className={`inline-flex items-center gap-0.5 font-medium tabular-nums ${up ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}
        >
          <TrendIcon up={up} />
          {up ? "+" : ""}
          {Math.abs(deltaPercent).toFixed(1)}%
        </span>
        <span className="text-muted">{deltaLabel}</span>
      </p>
    </article>
  );
}

export function MetricKpiCardGrid({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4 ${className}`}
    >
      {children}
    </div>
  );
}

function TickProgress({
  filled,
  accentColor,
  className = "",
}: {
  filled: number;
  accentColor: string;
  className?: string;
}) {
  return (
    <div
      className={`flex h-5 items-end gap-[2px] ${className}`}
      role="progressbar"
      aria-valuenow={filled}
      aria-valuemin={0}
      aria-valuemax={TICKS}
    >
      {Array.from({ length: TICKS }, (_, i) => (
        <span
          key={i}
          className="min-w-0 flex-1 rounded-sm"
          style={{
            height: "100%",
            backgroundColor: i < filled ? accentColor : "var(--admin-border)",
            opacity: i < filled ? 1 : 0.55,
          }}
        />
      ))}
    </div>
  );
}

function MetricIcon({ name }: { name: MetricKpiIcon }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "size-[18px]",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (name === "wallet") {
    return (
      <svg {...common}>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18" />
        <path d="M16 14h2" />
      </svg>
    );
  }
  if (name === "retention") {
    return (
      <svg {...common}>
        <path d="M4 16l4.5-5 3.5 3L20 6" />
        <path d="M15 6h5v5" />
      </svg>
    );
  }
  if (name === "customers") {
    return (
      <svg {...common}>
        <circle cx="10" cy="8" r="3.5" />
        <path d="M4 20c0-3.5 2.7-6 6-6s6 2.5 6 6" />
        <path d="M17 8v3M17 14h3" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M9 6.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5c0 1.8-2 2.5-3 3.5S9 11.5 9 13c0 1.7 1.4 3 3 3" />
      <path d="M12 4v1M12 16v1" />
      <path d="M6.5 9.5h11M5.5 14.5h13" opacity="0.5" />
    </svg>
  );
}

function KebabIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
      <circle cx="8" cy="3.25" r="1" fill="currentColor" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
      <circle cx="8" cy="12.75" r="1" fill="currentColor" />
    </svg>
  );
}

function TrendIcon({ up }: { up: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`size-3.5 ${up ? "" : "rotate-180"}`}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 11 L8 5 L14 11" />
    </svg>
  );
}