"use client";

import { useDismissable } from "@/components/stackwise/use-dismissable";
import type { ReactNode } from "react";
import { useId, useRef, useState } from "react";

export type MetricKpiIcon = "revenue" | "wallet" | "retention" | "customers";

export type MetricKpiMenuItem = {
  id: string;
  label: string;
};

export type MetricKpiCardProps = {
  label: string;
  value: string;
  /** 0–1 — share of tick bar filled with `accentColor` */
  progress: number;
  accentColor: string;
  deltaPercent: number;
  deltaLabel?: string;
  icon?: MetricKpiIcon;
  menuItems?: MetricKpiMenuItem[];
  onMenuAction?: (id: string) => void;
  className?: string;
};

const TICKS = 52;

const DEFAULT_MENU: MetricKpiMenuItem[] = [
  { id: "view", label: "View details" },
  { id: "export", label: "Export CSV" },
  { id: "pin", label: "Pin to dashboard" },
];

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
  menuItems = DEFAULT_MENU,
  onMenuAction,
  className = "",
}: MetricKpiCardProps) {
  const filled = Math.round(clamp01(progress) * TICKS);
  const up = deltaPercent >= 0;
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useDismissable(menuOpen, () => setMenuOpen(false), menuRef);

  return (
    <article
      className={`flex min-w-0 flex-col rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04),var(--admin-panel-inset)] sm:p-5 ${className}`}
    >
      <header className="flex min-w-0 items-center gap-2">
        <MetricIconBadge name={icon} />
        <p className="min-w-0 flex-1 truncate text-[13px] font-medium leading-snug text-muted">{label}</p>
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
            aria-label={`${label} options`}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-controls={menuOpen ? menuId : undefined}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <KebabIcon />
          </button>
          {menuOpen ? (
            <div
              id={menuId}
              role="menu"
              className="absolute right-0 z-20 mt-1 min-w-[11rem] rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1 shadow-[0_12px_28px_-8px_rgb(0_0_0/0.22)]"
            >
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className="flex w-full rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-[var(--admin-surface-hover)]"
                  onClick={() => {
                    onMenuAction?.(item.id);
                    setMenuOpen(false);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </header>

      <p className="mt-3 text-[1.625rem] font-semibold leading-none tracking-tight tabular-nums text-foreground">
        {value}
      </p>

      <TickProgress filled={filled} accentColor={accentColor} className="mt-4" />

      <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] leading-snug">
        <span
          className={`inline-flex items-center gap-1 font-semibold tabular-nums ${up ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}
        >
          <TrendIcon up={up} />
          {up ? "+" : "-"}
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
  const track = "color-mix(in srgb, var(--admin-border) 50%, var(--admin-canvas))";
  return (
    <div
      className={`min-w-0 w-full overflow-hidden rounded-md bg-[var(--admin-canvas)] px-1.5 py-1.5 ${className}`}
      role="progressbar"
      aria-valuenow={filled}
      aria-valuemin={0}
      aria-valuemax={TICKS}
    >
      <div className="flex h-5 min-w-0 gap-[2px]">
        {Array.from({ length: TICKS }, (_, i) => {
          const on = i < filled;
          return (
            <span
              key={i}
              className="min-w-0 flex-1 rounded-full"
              style={{
                backgroundColor: on ? accentColor : track,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function MetricIconBadge({ name }: { name: MetricKpiIcon }) {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-[var(--admin-surface-hover)] text-muted">
      <MetricIcon name={name} />
    </span>
  );
}

function MetricIcon({ name }: { name: MetricKpiIcon }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "size-[15px] shrink-0",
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
        <rect x="3.75" y="5.75" width="16.5" height="13.5" rx="2" />
        <path d="M14.5 10.75H20.25V14.25H14.5Q12.75 14.25 12.75 12.5Q12.75 10.75 14.5 10.75Z" />
      </svg>
    );
  }
  if (name === "retention") {
    return (
      <svg {...common}>
        <path d="M7.75 16.25L16.25 7.75" />
        <path d="M9.25 7.75H16.25V14.75" />
      </svg>
    );
  }
  if (name === "customers") {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="3.75" />
        <path d="M4.75 20.25Q4.75 14.25 12 14.25Q19.25 14.25 19.25 20.25Z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="4.75" y="13.25" width="3.5" height="7" rx="1.75" />
      <rect x="10.25" y="8.75" width="3.5" height="11.5" rx="1.75" />
      <rect x="15.75" y="3.75" width="3.5" height="16.5" rx="1.75" />
    </svg>
  );
}

function KebabIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
      <circle cx="8" cy="3.25" r="1.15" fill="currentColor" />
      <circle cx="8" cy="8" r="1.15" fill="currentColor" />
      <circle cx="8" cy="12.75" r="1.15" fill="currentColor" />
    </svg>
  );
}

function TrendIcon({ up }: { up: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-3.5"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {up ? (
        <>
          <path d="M2.5 11.5 L8 6 L11 9 L13.5 6.5" />
          <path d="M10 6h3.5v3.5" />
        </>
      ) : (
        <>
          <path d="M2.5 4.5 L8 10 L11 7 L13.5 10.5" />
          <path d="M10 10h3.5v-3.5" />
        </>
      )}
    </svg>
  );
}