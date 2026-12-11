"use client";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/AdminDataTable";
import { AdminPanelPagination } from "@/components/admin/AdminPanelPagination";
import {
  StackwiseCalendar,
  StackwiseColorPicker,
  StackwiseDatePicker,
  StackwiseFilePicker,
  StackwiseMultiSelect,
  StackwiseSelect,
  StackwiseTimePicker,
  EXECUTION_STATUS_COLORS,
  ExecutionStatusCard,
  SystemStatusCard,
  AddCardModal,
  RunCreditsCard,
  SignInPage,
  UserProfileMenu,
  TranscriptDiffDrawer,
  LiveConsoleDrawer,
  RepoScanDrawer,
  LiveEvalDrawer,
  AlertsByDayCard,
} from "@/components/stackwise";
import { AlertsByDayCardDemo } from "@/lib/admin/alerts-by-day-card-demo";
import { alertsByDayDemoSeries } from "@/lib/admin/alerts-by-day-demo-data";
import { UserProfileMenuDemo } from "@/lib/admin/user-profile-menu-demo";
import { TranscriptDiffDrawerDemo } from "@/lib/admin/transcript-diff-drawer-demo";
import { LiveConsoleDrawerDemo } from "@/lib/admin/live-console-drawer-demo";
import { RepoScanDrawerDemo } from "@/lib/admin/repo-scan-drawer-demo";
import { LiveEvalDrawerDemo } from "@/lib/admin/live-eval-drawer-demo";
import { runCreditsDemoProps } from "@/lib/admin/run-credits-card-demo-data";
import { AddCardModalDemo } from "@/lib/admin/add-card-modal-demo";
import { SignInPageDemo } from "@/lib/admin/sign-in-page-demo";
import { RunCreditsCardDemo } from "@/lib/admin/run-credits-card-demo";
import { ConditionStatusDemoStack } from "@/lib/admin/condition-status-demo";
import { executionStatusDemoProps } from "@/lib/admin/execution-status-demo";
import { MetricKpiDemoGrid } from "@/lib/admin/metric-kpi-demo";
import { systemStatusDemoServices } from "@/lib/admin/system-status-demo";
import { ADMIN_INPUT } from "@/lib/ui/admin";
import { isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { useMemo, useState, type ReactNode } from "react";

function PlaygroundShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative z-0 mx-auto w-full overflow-visible rounded-md border border-[var(--admin-border)] bg-[var(--admin-canvas)] p-4 text-foreground sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

const LIVE_GALLERY_PREVIEW_SLUGS = new Set([
  "add-card-modal",
  "sign-in-page",
  "run-credits-card",
  "user-profile-menu",
  "transcript-diff-drawer",
  "live-console-drawer",
  "repo-scan-drawer",
  "live-eval-drawer",
  "alerts-by-day-card",
]);

function ScaledGalleryPreview({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  const scale = Math.min(1, 292 / width, 214 / height);
  return (
    <div className="sw-gal-live-scale">
      <div className="sw-gal-live-scale__inner" style={{ width, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

/** Gallery stage art — live scaled components or static miniatures (playground on click). */
export function StackwiseComponentThumbnail({ slug }: { slug: string }) {
  if (LIVE_GALLERY_PREVIEW_SLUGS.has(slug)) {
    return (
      <div className="h-full min-h-0 w-full flex-1" aria-hidden>
        {thumbnailForSlug(slug)}
      </div>
    );
  }

  const stageMax =
    slug === "metric-kpi-cards" ||
    slug === "execution-status-card" ||
    slug === "alerts-by-day-card" ||
    slug === "condition-status" ||
    slug === "admin-data-table" ||
    slug === "calendar"
      ? "max-w-full"
      : "max-w-[13rem]";
  return (
    <div className="sw-gal-preview-frame" aria-hidden>
      <div className={`flex h-full min-h-0 w-full items-center justify-center overflow-hidden p-1.5 ${stageMax}`}>
        {thumbnailForSlug(slug)}
      </div>
    </div>
  );
}

/** Wireframe tokens — readable on dark preview frame inside light gallery tiles */
const GAL_INK = "bg-white/85";
const GAL_MUTE = "bg-white/38";
const GAL_LINE = "border-white/14";
const GAL_SURFACE = "border-white/12 bg-[#111111]";
const GAL_CANVAS = "bg-[#050505]";
const GAL_ACCENT = "bg-[var(--accent,#e24b5c)]";

function thumbnailForSlug(slug: string): ReactNode {
  const field = `${ADMIN_INPUT} flex items-center gap-2 text-left text-xs text-foreground`;
  switch (slug) {
    case "date-picker":
      return (
        <div className={field}>
          <CalendarIcon />
          <span>Fri, Dec 11, 2026</span>
        </div>
      );
    case "time-picker":
      return (
        <div className={field}>
          <ClockIcon />
          <span>2:30 PM</span>
        </div>
      );
    case "color-picker":
      return (
        <div className="flex items-center gap-2">
          <span className="size-8 shrink-0 rounded-md border border-[var(--admin-border)] bg-[#6366f1]" />
          <div className={field}>
            <span className="font-mono text-[11px]">#6366F1</span>
          </div>
        </div>
      );
    case "file-picker":
      return (
        <div className="rounded-lg border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-5 text-center text-[10px] leading-snug text-muted">
          Drop files or browse
        </div>
      );
    case "select":
      return (
        <div className={`${field} justify-between`}>
          <span>Europe</span>
          <ChevronIcon />
        </div>
      );
    case "multi-select":
      return (
        <div className={`${field} min-h-9 flex-wrap gap-1 py-1.5`}>
          <span className="rounded-md bg-[var(--admin-nav-active)] px-1.5 py-0.5 text-[10px]">CRM</span>
          <span className="rounded-md bg-[var(--admin-nav-active)] px-1.5 py-0.5 text-[10px]">+2</span>
        </div>
      );
    case "calendar":
      return <MiniCalendarArt />;
    case "admin-data-table":
      return <MiniTableArt />;
    case "admin-panel-pagination":
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
          <span className="tabular-nums">1–4 of 6</span>
          <span className="flex gap-0.5">
            <span className="grid size-6 place-items-center rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] text-foreground">
              1
            </span>
            <span className="grid size-6 place-items-center rounded border border-[var(--admin-border)] text-muted">2</span>
          </span>
        </div>
      );
    case "system-status-card":
      return <MiniSystemStatusArt />;
    case "metric-kpi-cards":
      return <MiniMetricKpiArt />;
    case "condition-status":
      return <MiniConditionStatusArt />;
    case "execution-status-card":
      return <MiniExecutionStatusArt />;
    case "add-card-modal":
      return (
        <ScaledGalleryPreview width={672} height={400}>
          <AddCardModal className="w-[42rem] max-w-none shadow-none" />
        </ScaledGalleryPreview>
      );
    case "sign-in-page":
      return (
        <ScaledGalleryPreview width={920} height={520}>
          <SignInPage
            showTwoFactor
            className="w-[57.5rem] min-h-0 overflow-hidden rounded-lg border border-[var(--admin-border)]"
          />
        </ScaledGalleryPreview>
      );
    case "run-credits-card":
      return (
        <ScaledGalleryPreview width={520} height={620}>
          <RunCreditsCard {...runCreditsDemoProps()} className="w-[32.5rem] shadow-none" />
        </ScaledGalleryPreview>
      );
    case "user-profile-menu":
      return (
        <ScaledGalleryPreview width={320} height={380}>
          <UserProfileMenu activeItemId="preferences" theme="light" className="shadow-none" />
        </ScaledGalleryPreview>
      );
    case "transcript-diff-drawer":
      return (
        <ScaledGalleryPreview width={960} height={720}>
          <TranscriptDiffDrawer className="w-[60rem] max-h-[45rem] shadow-none" />
        </ScaledGalleryPreview>
      );
    case "live-console-drawer":
      return (
        <ScaledGalleryPreview width={520} height={640}>
          <LiveConsoleDrawer className="w-[32.5rem] max-h-[40rem] shadow-none" />
        </ScaledGalleryPreview>
      );
    case "repo-scan-drawer":
      return (
        <ScaledGalleryPreview width={480} height={680}>
          <RepoScanDrawer className="w-[30rem] max-h-[42.5rem] shadow-none" />
        </ScaledGalleryPreview>
      );
    case "live-eval-drawer":
      return (
        <ScaledGalleryPreview width={520} height={680}>
          <LiveEvalDrawer className="w-[32.5rem] max-h-[42.5rem] shadow-none" />
        </ScaledGalleryPreview>
      );
    case "alerts-by-day-card":
      return (
        <ScaledGalleryPreview width={640} height={420}>
          <AlertsByDayCard
            days={alertsByDayDemoSeries()}
            showDailyAverage
            className="w-[40rem] max-w-none shadow-none"
          />
        </ScaledGalleryPreview>
      );
    default:
      return <div className="text-center text-[10px] text-muted">Preview</div>;
  }
}

function MiniCalendarArt() {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-2 text-[9px]">
      <div className="mb-1.5 text-center text-[10px] font-medium text-foreground">December 2026</div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-muted">
        {days.map((d, i) => (
          <span key={i} className="py-0.5 font-medium">
            {d}
          </span>
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <span
            key={i}
            className={`grid min-h-[1.35rem] place-items-center rounded text-[9px] tabular-nums ${
              i === 10
                ? "rounded-md bg-accent px-0.5 text-[11px] font-semibold text-white shadow-[0_0_0_1px_var(--accent)]"
                : "text-muted"
            }`}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

const MINI_KPI_TILES = [
  { label: "Total revenue", value: "$48,290", progress: 0.32, color: "#ef5f52", delta: 18.4, icon: "revenue" as const },
  { label: "Net cash flow", value: "$12,840", progress: 0.58, color: "#3b82f6", delta: 24.8, icon: "wallet" as const },
  { label: "NRR", value: "132%", progress: 0.18, color: "#22c55e", delta: 4.8, icon: "retention" as const },
  { label: "Customers", value: "2,847", progress: 0.24, color: "#eab308", delta: 12.6, icon: "customers" as const },
];

function MiniMetricKpiArt() {
  return (
    <div className="grid w-full grid-cols-2 gap-1.5">
      {MINI_KPI_TILES.map((tile) => (
        <MiniMetricKpiTile key={tile.label} {...tile} />
      ))}
    </div>
  );
}

function MiniMetricKpiTile({
  label,
  value,
  progress,
  color,
  delta,
  icon,
}: (typeof MINI_KPI_TILES)[number]) {
  const track = "color-mix(in srgb, var(--admin-border) 50%, var(--admin-canvas))";
  const filled = Math.round(progress * 28);
  return (
    <div className="flex min-w-0 flex-col rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),var(--admin-panel-inset)]">
      <div className="flex min-w-0 items-center gap-1">
        <span className="grid size-4 shrink-0 place-items-center rounded-[4px] bg-[var(--admin-surface-hover)] text-muted">
          <MiniMetricKpiIcon name={icon} />
        </span>
        <span className="min-w-0 flex-1 truncate text-[7px] font-medium leading-tight text-muted">{label}</span>
        <span className="flex shrink-0 flex-col gap-[2px] px-0.5 text-muted" aria-hidden>
          <span className="size-[2px] rounded-full bg-current" />
          <span className="size-[2px] rounded-full bg-current" />
          <span className="size-[2px] rounded-full bg-current" />
        </span>
      </div>
      <span className="mt-1 truncate text-[11px] font-semibold leading-none tabular-nums text-foreground">{value}</span>
      <div className="mt-1 min-w-0 overflow-hidden rounded-[4px] bg-[var(--admin-canvas)] px-0.5 py-0.5">
        <div className="flex h-2 min-w-0 gap-px">
          {Array.from({ length: 28 }, (_, i) => (
            <span
              key={i}
              className="min-w-0 flex-1 rounded-full"
              style={{ backgroundColor: i < filled ? color : track }}
            />
          ))}
        </div>
      </div>
      <span className="mt-1 text-[6px] font-semibold tabular-nums text-emerald-600">+{delta.toFixed(1)}%</span>
    </div>
  );
}

function MiniMetricKpiIcon({ name }: { name: (typeof MINI_KPI_TILES)[number]["icon"] }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "size-2.5",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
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

function MiniConditionStatusArt() {
  const chip =
    "inline-flex h-6 items-center gap-1 rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-1.5 text-[9px] font-medium shadow-[0_1px_2px_rgb(0_0_0/0.04)]";
  const tag =
    "inline-flex h-4 items-center gap-1 rounded bg-[color-mix(in_srgb,var(--admin-border)_28%,var(--admin-surface))] px-1 text-[8px] font-medium text-foreground";
  return (
    <div className="w-full rounded-lg bg-[color-mix(in_srgb,var(--admin-border)_14%,var(--admin-canvas))] p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[9px] font-medium text-muted">and</span>
        <span className={chip}>
          <MiniWarningGlyph />
          <span className="font-mono text-[8px] text-muted">status</span>
          <ChevronIcon />
        </span>
        <span className={`${chip} text-foreground`}>
          is any of
          <ChevronIcon />
        </span>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <div className={`${chip} h-7 min-h-7 flex-1 flex-wrap justify-start gap-1 py-0.5`}>
          {["Error", "Timeout"].map((label) => (
            <span key={label} className={tag}>
              <span className="size-1.5 shrink-0 rounded-full bg-red-500" />
              {label}
              <span className="text-[10px] leading-none text-muted">×</span>
            </span>
          ))}
          <ChevronIcon />
        </div>
        <span className="grid size-6 shrink-0 place-items-center text-muted">
          <MiniTrashGlyph />
        </span>
      </div>
    </div>
  );
}

function MiniWarningGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M8 2.5L13.5 12.5H2.5L8 2.5Z" strokeLinejoin="round" />
      <path d="M8 6.5V9" strokeLinecap="round" />
    </svg>
  );
}

function MiniTrashGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M6.25 3.25h3.5" strokeLinecap="round" />
      <path d="M5.5 3.25V2.75a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 .75.75v.5" />
      <path d="M3.25 4.25h9.5" strokeLinecap="round" />
      <path d="M4.75 4.25l.5 7.25a.75.75 0 0 0 .75.7h4a.75.75 0 0 0 .75-.7l.5-7.25" strokeLinejoin="round" />
    </svg>
  );
}

function MiniRunCreditsArt() {
  const rowBar = "h-1 min-w-[2.5rem] flex-1 overflow-hidden rounded-[2px] bg-white/10";
  const shares = [72, 58, 45, 32];
  return (
    <div className={`flex h-full min-h-0 w-full flex-col overflow-hidden rounded-md border ${GAL_SURFACE}`}>
      <div className={`shrink-0 border-b ${GAL_LINE} p-2`}>
        <div className="flex items-start justify-between gap-1.5">
          <div className="flex min-w-0 items-start gap-1.5">
            <span className={`grid size-6 shrink-0 place-items-center rounded-[3px] border ${GAL_LINE} ${GAL_CANVAS} text-[var(--accent)]`}>
              <svg viewBox="0 0 20 20" className="size-3.5" fill="currentColor" aria-hidden>
                <path d="M11.2 2.5 5.5 11h4.3l-.8 6.5L14.5 9h-4.3l1-6.5Z" />
              </svg>
            </span>
            <div className="min-w-0 space-y-1">
              <span className={`block h-2 w-14 rounded-[2px] ${GAL_INK}`} />
              <span className={`block h-1.5 w-20 rounded-[2px] ${GAL_MUTE}`} />
            </div>
          </div>
          <span className={`h-4 shrink-0 rounded-[3px] border border-[var(--accent)]/35 bg-[var(--accent)]/12 px-1 text-[6px] font-semibold leading-[1rem] text-[var(--accent)]`}>
            D26
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="relative grid size-11 shrink-0 place-items-center">
            <svg viewBox="0 0 48 48" className="size-11 -rotate-90" aria-hidden>
              <circle cx="24" cy="24" r="18" fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="5" />
              <circle
                cx="24"
                cy="24"
                r="18"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="77 113"
              />
            </svg>
            <span className="absolute text-[7px] font-semibold text-white/90">68%</span>
          </div>
          <div className="min-w-0 flex-1">
            <span className={`block h-1.5 w-10 rounded-[2px] ${GAL_MUTE}`} />
            <span className={`mt-1 block h-2.5 w-[85%] rounded-[2px] ${GAL_INK}`} />
            <span className="mt-1 flex gap-1">
              <span className={`h-3.5 min-w-0 flex-1 rounded-[3px] ${GAL_ACCENT}`} />
              <span className={`h-3.5 w-10 rounded-[3px] border ${GAL_LINE} ${GAL_CANVAS}`} />
            </span>
          </div>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-2 pb-2 pt-1.5">
        <div className="flex shrink-0 justify-between gap-2">
          <span className={`h-1.5 w-16 rounded-[2px] ${GAL_MUTE}`} />
          <span className={`h-1.5 w-8 rounded-[2px] ${GAL_MUTE}`} />
        </div>
        <ul className="mt-1 min-h-0 flex-1 space-y-0.5 overflow-hidden">
          {shares.map((w, i) => (
            <li key={i} className={`flex items-center gap-1 border-t ${GAL_LINE} py-[3px] first:border-0 first:pt-0`}>
              <span className={`size-3.5 shrink-0 rounded-[2px] border ${GAL_LINE} ${GAL_CANVAS}`} />
              <span className={`h-1.5 min-w-0 flex-[1.2] rounded-[2px] ${GAL_INK}`} />
              <span className={`h-1.5 w-5 shrink-0 rounded-[2px] ${GAL_MUTE}`} />
              <span className={rowBar}>
                <span className={`block h-full rounded-[2px] ${GAL_ACCENT}`} style={{ width: `${w}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MiniSignInPageArt() {
  const field = `h-2.5 w-full rounded-[3px] border ${GAL_LINE} ${GAL_CANVAS}`;
  const card = `flex min-h-0 flex-col rounded-[4px] border ${GAL_SURFACE} p-1.5`;
  return (
    <div className={`flex h-full min-h-0 w-full flex-col gap-1 overflow-hidden rounded-md ${GAL_CANVAS} p-1`}>
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_0.45rem_1fr] items-stretch gap-0">
        <div className={`${card} justify-between`}>
          <div>
            <span className={`block h-2 w-[70%] rounded-[2px] ${GAL_INK}`} />
            <span className={`mt-1 block h-1.5 w-[90%] rounded-[2px] ${GAL_MUTE}`} />
            <div className="mt-1.5 flex gap-0.5">
              <span className={`${field} h-3 flex-1`} />
              <span className={`${field} h-3 flex-1`} />
            </div>
          </div>
          <div className="mt-1 space-y-1">
            <span className={`block ${field} border-[var(--accent)]/50`} />
            <span className={`block ${field}`} />
            <span className={`mt-0.5 block h-3.5 w-full rounded-[3px] ${GAL_ACCENT}`} />
          </div>
        </div>
        <div className="flex items-center justify-center">
          <span className={`grid size-2 place-items-center rounded-[2px] border ${GAL_LINE} ${GAL_SURFACE} text-white/50`}>
            <svg viewBox="0 0 8 8" className="size-1.5" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
              <path d="M1 4h5M4.5 2l2 2-2 2" />
            </svg>
          </span>
        </div>
        <div className={`${card} justify-between`}>
          <div>
            <span className={`inline-block size-3.5 rounded-[3px] bg-[var(--accent)]/20`} />
            <span className={`mt-1 block h-2 w-[80%] rounded-[2px] ${GAL_INK}`} />
          </div>
          <div>
            <div className="grid grid-cols-6 gap-px">
              {["2", "7", "5", "", "", ""].map((d, i) => (
                <span
                  key={i}
                  className={`flex h-4 items-center justify-center rounded-[2px] border text-[7px] font-semibold tabular-nums ${
                    i === 3 ? "border-[var(--accent)] text-white/90" : `${GAL_LINE} text-white/55`
                  } ${GAL_CANVAS}`}
                >
                  {d}
                </span>
              ))}
            </div>
            <span className={`mt-1 block h-3.5 w-full rounded-[3px] ${GAL_ACCENT}`} />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 justify-center gap-0.5">
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i} className={`h-2.5 w-10 rounded-[3px] border border-amber-500/25 bg-amber-500/15`} />
        ))}
      </div>
    </div>
  );
}

function MiniAddCardModalArt() {
  const field = `h-3 w-full rounded-[3px] border ${GAL_LINE} ${GAL_CANVAS}`;
  return (
    <div className={`flex h-full min-h-0 w-full flex-col overflow-hidden rounded-md border ${GAL_SURFACE}`}>
      <div className="flex items-center gap-2 border-b border-[var(--admin-border)] px-2.5 py-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#ff6b4a]/14">
          <span className="h-2 w-3 rounded-[2px] border border-[#ff5a3c]/80" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <span className={`block h-2 w-14 rounded-[2px] ${GAL_INK}`} />
          <span className={`block h-1.5 w-20 rounded-[2px] ${GAL_MUTE}`} />
        </div>
        <span className="size-4 shrink-0 rounded-[3px] border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[1fr_4.5rem] gap-1.5 p-2">
        <div className="flex min-h-0 flex-col justify-between gap-1">
          <span className={`block ${field} border-[#fd5c3f]/90`} />
          <div className="grid grid-cols-2 gap-1">
            <span className={field} />
            <span className={field} />
          </div>
          <span className={`block ${field}`} />
          <span className={`block ${field}`} />
          <span className="mt-0.5 flex items-center gap-1">
            <span className="size-2.5 rounded-[2px] border border-[#ff5a3c] bg-[#ff5a3c]/20" />
            <span className={`h-1.5 w-14 rounded-[2px] ${GAL_MUTE}`} />
          </span>
        </div>
        <div className={`flex min-h-0 flex-col rounded-[4px] border ${GAL_LINE} ${GAL_CANVAS} p-1`}>
          <span className={`mb-1 block h-1.5 w-7 rounded-[2px] ${GAL_MUTE}`} />
          <div className="flex min-h-0 flex-1 flex-col rounded-[4px] bg-gradient-to-br from-[#ff7a55] to-[#ff5a3c] p-1.5">
            <div className="flex justify-between">
              <span className="h-1 w-6 rounded-sm bg-white/35" />
              <span className="h-1 w-4 rounded-sm bg-white/25" />
            </div>
            <span className="mt-1.5 h-2 w-3 rounded-[2px] bg-[#e8b84a]" />
            <div className="mt-1 flex gap-px">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} className="h-1 flex-1 rounded-[1px] bg-white/30" />
              ))}
            </div>
            <div className="mt-auto flex items-end justify-between pt-1">
              <span className="h-1 w-5 rounded-sm bg-white/25" />
              <span className="h-1 w-4 rounded-sm bg-white/25" />
              <span className="flex -space-x-1">
                <span className="size-1.5 rounded-full bg-white/90" />
                <span className="size-1.5 rounded-full bg-white/50" />
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className={`flex shrink-0 items-center justify-between gap-2 border-t ${GAL_LINE} ${GAL_CANVAS} px-2 py-1.5`}>
        <span className={`h-1.5 w-12 rounded-[2px] ${GAL_MUTE}`} />
        <div className="flex gap-1">
          <span className={`h-3.5 w-8 rounded-[3px] border ${GAL_LINE} ${GAL_SURFACE}`} />
          <span className={`h-3.5 w-10 rounded-[3px] ${GAL_ACCENT}`} />
        </div>
      </div>
    </div>
  );
}

function MiniExecutionStatusArt() {
  const c = EXECUTION_STATUS_COLORS;
  const miniRuns: (keyof typeof c)[] = Array.from({ length: 48 }, () => "completed");
  miniRuns[11] = "failed";
  miniRuns[30] = "failed";
  miniRuns[31] = "failed";
  miniRuns[40] = "queued";
  miniRuns[41] = "queued";
  miniRuns[42] = "queued";
  for (let i = 43; i < 48; i++) miniRuns[i] = "running";
  return (
    <div className={`flex h-full min-h-0 w-full flex-col rounded-md border ${GAL_SURFACE} p-2.5`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[7px] font-semibold tracking-[0.12em] text-white/45 uppercase">Execution status</span>
        <span className="text-[7px] text-white/40">Last 24h</span>
      </div>
      <p className="mt-2 leading-none">
        <span className="text-xl font-semibold tabular-nums text-white/90">648</span>
        <span className="ml-1 text-[8px] font-medium text-white/40">executions</span>
      </p>
      <p className="mt-1 text-[8px]">
        <span className="font-semibold" style={{ color: c.completed }}>
          88.1%
        </span>
        <span className="text-muted"> completed</span>
      </p>
      <div className="mt-2 flex h-1 gap-px">
        {[
          { k: "completed" as const, w: 571 },
          { k: "running" as const, w: 38 },
          { k: "queued" as const, w: 14 },
          { k: "failed" as const, w: 25 },
        ].map(({ k, w }) => (
          <span key={k} className="h-full min-w-[2px] rounded-full" style={{ flex: w, backgroundColor: c[k] }} />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[7px] text-muted">
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: c.completed }} />
          571
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: c.running }} />
          38
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: c.queued }} />
          14
        </span>
        <span className="flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: c.failed }} />
          25
        </span>
      </div>
      <div className="mt-2 border-t border-dotted border-[var(--admin-border)] pt-2">
        <div className="flex flex-col gap-0.5">
          {[miniRuns.slice(0, 24), miniRuns.slice(24)].map((row, ri) => (
            <div key={ri} className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-px">
              {row.map((state, i) => (
                <span
                  key={`${ri}-${i}`}
                  className="h-1.5 min-w-0 rounded-[2px]"
                  style={{ backgroundColor: c[state] }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniSystemStatusArt() {
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-2 text-[8px] shadow-[var(--admin-panel-inset)]">
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold text-foreground">System status</span>
        <span className="rounded-md bg-emerald-500/15 px-1 py-px text-[7px] text-emerald-700">OK</span>
      </div>
      <div className="mt-2 space-y-1.5">
        {["Bank", "Pay", "Reports"].map((label, row) => (
          <div key={label}>
            <span className="text-muted">{label}</span>
            <div className="mt-0.5 flex h-4 gap-px">
              {Array.from({ length: 24 }, (_, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-full bg-emerald-500"
                  style={{
                    backgroundColor:
                      row === 0 && i === 18 ? "#f97316" : row === 2 && i === 10 ? "#eab308" : "#22c55e",
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniTableArt() {
  return (
    <div className="overflow-hidden rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[9px]">
      <div className="grid grid-cols-2 gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] px-2 py-1 font-medium uppercase tracking-wide text-muted">
        <span>Client</span>
        <span>Status</span>
      </div>
      {[
        ["Acme", "Active"],
        ["Globex", "Active"],
        ["Northwind", "Review"],
      ].map(([a, b]) => (
        <div key={a} className="grid grid-cols-2 gap-2 border-b border-[var(--admin-border)] px-2 py-1 last:border-0">
          <span className="text-foreground">{a}</span>
          <span className="text-muted">{b}</span>
        </div>
      ))}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0 opacity-60" aria-hidden>
      <rect x="3" y="4" width="14" height="13" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M3 7.5h14M7 2.5v3M13 2.5v3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0 opacity-60" aria-hidden>
      <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M10 6v4l2.5 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 opacity-50" aria-hidden>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function StackwiseComponentPlayground({ slug }: { slug: string }) {
  switch (slug) {
    case "date-picker":
      return <DatePickerDemo />;
    case "time-picker":
      return <TimePickerDemo />;
    case "color-picker":
      return <ColorPickerDemo />;
    case "file-picker":
      return <FilePickerDemo />;
    case "select":
      return <SelectDemo />;
    case "multi-select":
      return <MultiSelectDemo />;
    case "calendar":
      return <CalendarDemo />;
    case "admin-data-table":
      return <DataTableDemo />;
    case "admin-panel-pagination":
      return <PaginationDemo />;
    case "system-status-card":
      return <SystemStatusDemo />;
    case "metric-kpi-cards":
      return <MetricKpiDemo />;
    case "condition-status":
      return <ConditionStatusDemo />;
    case "execution-status-card":
      return <ExecutionStatusDemo />;
    case "add-card-modal":
      return <AddCardModalDemo />;
    case "sign-in-page":
      return <SignInPageDemo />;
    case "run-credits-card":
      return <RunCreditsCardDemo />;
    case "user-profile-menu":
      return <UserProfileMenuDemo />;
    case "transcript-diff-drawer":
      return <TranscriptDiffDrawerDemo />;
    case "live-console-drawer":
      return <LiveConsoleDrawerDemo />;
    case "repo-scan-drawer":
      return <RepoScanDrawerDemo />;
    case "live-eval-drawer":
      return <LiveEvalDrawerDemo />;
    case "alerts-by-day-card":
      return <AlertsByDayCardDemo />;
    default:
      return <p className="text-sm text-muted">Playground not wired for {slug}.</p>;
  }
}

function DatePickerDemo() {
  const [value, setValue] = useState("2026-12-11");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseDatePicker value={value} onChange={setValue} className="min-h-[19rem]" />
    </PlaygroundShell>
  );
}

function TimePickerDemo() {
  const [value, setValue] = useState("14:30");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseTimePicker value={value} onChange={setValue} className="min-h-[19rem]" />
    </PlaygroundShell>
  );
}

function ColorPickerDemo() {
  const [value, setValue] = useState("#6366f1");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseColorPicker value={value} onChange={setValue} />
    </PlaygroundShell>
  );
}

function FilePickerDemo() {
  return (
    <PlaygroundShell className="max-w-lg">
      <StackwiseFilePicker
        assets={[]}
        assetUrl={() => "#"}
        onUploadFiles={() => {}}
        onAddLink={() => {}}
        onRemove={() => {}}
      />
    </PlaygroundShell>
  );
}

function SelectDemo() {
  const [value, setValue] = useState<"eu" | "us" | "apac">("eu");
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseSelect
        aria-label="Region"
        value={value}
        onChange={setValue}
        options={[
          { value: "eu", label: "Europe" },
          { value: "us", label: "Americas" },
          { value: "apac", label: "Asia Pacific" },
        ]}
      />
    </PlaygroundShell>
  );
}

function MultiSelectDemo() {
  const [values, setValues] = useState<string[]>(["crm"]);
  return (
    <PlaygroundShell className="max-w-sm">
      <StackwiseMultiSelect
        aria-label="Tags"
        values={values}
        onChange={setValues}
        options={[
          { value: "crm", label: "CRM" },
          { value: "pay", label: "Payments" },
          { value: "social", label: "Social" },
        ]}
      />
    </PlaygroundShell>
  );
}

function CalendarDemo() {
  const [cursor] = useState(() => startOfDay(new Date()));
  return (
    <PlaygroundShell className="w-full">
      <StackwiseCalendar
        cursor={cursor}
        visual="studio"
        selectedIso={isoDateLocal(cursor)}
        minMonthRowHeight="6rem"
        renderDayBody={() => null}
        className="text-sm"
      />
    </PlaygroundShell>
  );
}

function DataTableDemo() {
  type Row = { id: string; name: string; status: string };
  const rows: Row[] = useMemo(
    () => [
      { id: "1", name: "Acme Corp", status: "Active" },
      { id: "2", name: "Northwind", status: "Review" },
      { id: "3", name: "Globex", status: "Active" },
      { id: "4", name: "Initech", status: "Paused" },
      { id: "5", name: "Umbrella", status: "Active" },
      { id: "6", name: "Wayne", status: "Review" },
    ],
    [],
  );
  const columns: AdminTableColumn<Row>[] = useMemo(
    () => [
      { id: "name", label: "Client", sortValue: (r) => r.name, render: (r) => r.name },
      { id: "status", label: "Status", sortValue: (r) => r.status, render: (r) => r.status },
    ],
    [],
  );
  return (
    <PlaygroundShell className="w-full min-w-0 p-2 sm:p-3">
      <AdminDataTable
        rows={rows}
        columns={columns}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.name} ${r.status}`}
        defaultOrderBy="name"
        pageSize={5}
        minWidth="min(100%, 100%)"
      />
    </PlaygroundShell>
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(2);
  return (
    <PlaygroundShell>
      <AdminPanelPagination
        currentPage={page}
        totalPages={6}
        totalItems={48}
        pageSize={8}
        onPageChange={setPage}
      />
    </PlaygroundShell>
  );
}

function SystemStatusDemo() {
  return (
    <div className="w-full max-w-2xl">
      <SystemStatusCard services={systemStatusDemoServices()} />
    </div>
  );
}

function MetricKpiDemo() {
  return (
    <div className="w-full">
      <MetricKpiDemoGrid />
    </div>
  );
}

function ConditionStatusDemo() {
  return (
    <PlaygroundShell className="max-w-full border-0 bg-[color-mix(in_srgb,var(--admin-border)_16%,var(--admin-canvas))] shadow-none">
      <ConditionStatusDemoStack />
    </PlaygroundShell>
  );
}

function ExecutionStatusDemo() {
  return (
    <div className="w-full max-w-md">
      <ExecutionStatusCard {...executionStatusDemoProps()} />
    </div>
  );
}