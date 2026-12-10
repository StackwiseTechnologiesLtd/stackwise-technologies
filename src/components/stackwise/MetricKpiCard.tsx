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

const TICKS = 44;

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
      <header className="flex items-center gap-2">
        <MetricIcon name={icon} />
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
  const track = "color-mix(in srgb, var(--admin-border) 55%, var(--admin-canvas))";
  return (
    <div
      className={`rounded-md bg-[var(--admin-canvas)] px-1.5 py-1.5 ${className}`}
      role="progressbar"
      aria-valuenow={filled}
      aria-valuemin={0}
      aria-valuemax={TICKS}
    >
      <div className="flex h-[22px] items-stretch justify-between gap-[3px]">
        {Array.from({ length: TICKS }, (_, i) => {
          const on = i < filled;
          return (
            <span
              key={i}
              className="w-[3px] shrink-0 rounded-full"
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

function MetricIcon({ name }: { name: MetricKpiIcon }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "size-[18px] shrink-0 text-muted",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (name === "wallet") {
    return (
      <svg {...common}>
        <path d="M4 8.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.5" />
        <path d="M4 12h16" />
        <rect x="3" y="6" width="18" height="6" rx="2" />
        <path d="M17 14.5h1.5a1 1 0 0 1 0 2H17" />
      </svg>
    );
  }
  if (name === "retention") {
    return (
      <svg {...common}>
        <path d="M4 17l5.2-5.8 3.4 3.1L20 7" />
        <path d="M14 7h6v6" />
      </svg>
    );
  }
  if (name === "customers") {
    return (
      <svg {...common}>
        <circle cx="10" cy="8" r="3.25" />
        <path d="M4.5 19c0-3.2 2.5-5.5 5.5-5.5S15.5 15.8 15.5 19" />
        <circle cx="17.5" cy="9" r="2.25" />
        <path d="M15 17.5c.8-1.6 2.2-2.5 4-2.5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3v18" />
      <path d="M14.5 7.5a2.75 2.75 0 0 0-2.5-3c-1.8 0-3 1.2-3 2.65 0 2.4 3 2.9 3 5.35 0 1.55-1.25 2.75-3 2.75a3.1 3.1 0 0 1-2.85-2" />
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