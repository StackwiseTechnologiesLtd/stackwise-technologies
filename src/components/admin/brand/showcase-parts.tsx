"use client";

import { StackwiseSelect } from "@/components/stackwise/StackwiseSelect";
import type { ReactNode } from "react";
import {
  ADMIN_BTN_GHOST,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INSET,
  ADMIN_INPUT,
  ADMIN_PANEL_HEADER,
  ADMIN_TABLE_HEAD,
  ADMIN_TABLE_WRAP,
} from "@/lib/ui/admin";

export function ShowcaseKpiCard() {
  return (
    <div className="grid w-full max-w-sm grid-cols-2 gap-3">
      <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 shadow-[var(--admin-panel-inset)]">
        <p className="text-[11px] text-muted">Open approvals</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">4</p>
        <p className="mt-0.5 text-[11px] text-[var(--admin-warn)]">2 urgent</p>
      </div>
      <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 shadow-[var(--admin-panel-inset)]">
        <p className="text-[11px] text-muted">Cleared this week</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">$8.2k</p>
        <p className="mt-0.5 text-[11px] text-muted">3 payments</p>
      </div>
    </div>
  );
}

export function ShowcaseMetricDelta() {
  return (
    <div className="w-full max-w-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 shadow-[var(--admin-panel-inset)]">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs text-muted">Revenue MTD</p>
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
          +12.4%
        </span>
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">$48,290</p>
      <div className="mt-3 flex h-10 items-end gap-1">
        {[32, 48, 40, 72, 56, 88, 64].map((h, i) => (
          <span
            key={i}
            className="min-w-0 flex-1 rounded-sm bg-accent/80"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function ShowcasePanelSection() {
  return (
    <section className="w-full max-w-md overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)]">
      <div className={ADMIN_PANEL_HEADER}>
        <h2 className="text-sm font-semibold text-foreground">Integration health</h2>
        <button type="button" className={`${ADMIN_BTN_GHOST} !min-h-7 !px-2 text-xs`}>
          Refresh
        </button>
      </div>
      <div className={`mx-4 mb-4 mt-3 ${ADMIN_INSET} px-3 py-2.5 text-xs text-muted`}>
        Huginn webhooks — ready, last success 2h ago
      </div>
    </section>
  );
}

export function ShowcaseSystemStatus() {
  return (
    <div className="w-full max-w-sm">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
        <p className="text-sm font-medium text-foreground">Morning automations</p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-400" />
          Healthy
        </span>
      </div>
      <dl className="mt-3 space-y-2 text-xs">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Slack digest</dt>
          <dd className="text-foreground">08:12</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Follow-up drafts</dt>
          <dd className="text-foreground">3 queued</dd>
        </div>
      </dl>
    </div>
  );
}

export function ShowcaseDescriptionTable() {
  return (
    <div className={`w-full max-w-md ${ADMIN_TABLE_WRAP}`}>
      <table className="w-full text-left text-sm">
        <thead className={ADMIN_TABLE_HEAD}>
          <tr>
            <th className="px-3 py-2 font-medium">Field</th>
            <th className="px-3 py-2 font-medium">Value</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--admin-border)]">
          <tr className="bg-[var(--admin-surface)]">
            <td className="px-3 py-2 text-muted">Client</td>
            <td className="px-3 py-2 text-foreground">Quantum Innovations</td>
          </tr>
          <tr className="bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)]">
            <td className="px-3 py-2 text-muted">Stage</td>
            <td className="px-3 py-2">
              <StatusPill tone="accent">Proposal</StatusPill>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function ShowcaseDataTable() {
  return (
    <div className={`w-full max-w-lg ${ADMIN_TABLE_WRAP}`}>
      <div className="max-h-36 overflow-auto">
        <table className="w-full min-w-[280px] text-left text-sm">
          <thead className={`sticky top-0 z-[1] ${ADMIN_TABLE_HEAD}`}>
            <tr>
              <th className="px-3 py-2">Link</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {[
              { name: "Retainer — Dec", amount: "₦120,000", status: "Paid" as const },
              { name: "Opsis discovery", amount: "₦45,000", status: "Open" as const },
            ].map((row) => (
              <tr key={row.name} className="bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-hover)]">
                <td className="px-3 py-2 text-foreground">{row.name}</td>
                <td className="px-3 py-2 tabular-nums text-muted">{row.amount}</td>
                <td className="px-3 py-2">
                  <StatusPill tone={row.status === "Paid" ? "success" : "neutral"}>{row.status}</StatusPill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatusPill({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "success" | "warn" | "danger" | "neutral" | "accent";
}) {
  const styles: Record<typeof tone, string> = {
    success: "border-emerald-500/35 bg-emerald-500/10 text-emerald-400",
    warn: "border-[var(--admin-warn)]/40 bg-[var(--admin-warn)]/10 text-[var(--admin-warn)]",
    danger: "border-red-500/35 bg-red-500/10 text-red-300",
    neutral: "border-[var(--admin-border)] bg-[var(--admin-canvas)] text-muted",
    accent: "border-accent/40 bg-accent/10 text-accent",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

export function ShowcaseStatusPills() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <StatusPill tone="success">Connected</StatusPill>
      <StatusPill tone="warn">Needs review</StatusPill>
      <StatusPill tone="danger">Failed</StatusPill>
      <StatusPill tone="neutral">Draft</StatusPill>
      <StatusPill tone="accent">Marc</StatusPill>
    </div>
  );
}

export function ShowcaseActions() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" className={ADMIN_BTN_PRIMARY}>
        Primary
      </button>
      <button type="button" className={ADMIN_BTN_SECONDARY}>
        Secondary
      </button>
      <button type="button" className={ADMIN_BTN_GHOST}>
        Ghost
      </button>
    </div>
  );
}

export function ShowcaseFormFields() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">Invoice reference</span>
        <input className={ADMIN_INPUT} defaultValue="RET-2026-014" readOnly />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">Billing cadence</span>
        <StackwiseSelect
          aria-label="Billing cadence"
          value="monthly"
          onChange={() => {}}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "quarterly", label: "Quarterly" },
          ]}
        />
      </label>
    </div>
  );
}

export function ShowcaseEmptyState() {
  return (
    <div className="flex w-full max-w-sm flex-col items-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] px-6 py-8 text-center">
      <p className="text-sm font-medium text-foreground">No conversations yet</p>
      <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-muted">
        Start from Home or pick a skill to draft outreach with Marc.
      </p>
      <button type="button" className={`${ADMIN_BTN_SECONDARY} mt-4`}>
        Open Home
      </button>
    </div>
  );
}

export function ShowcasePagination() {
  return (
    <div className="flex items-center gap-1 text-sm text-muted">
      <button type="button" className="grid size-8 place-items-center rounded-md hover:bg-[var(--admin-surface-hover)]" aria-label="Previous page">
        «
      </button>
      {[1, 2, 3].map((page) => (
        <button
          key={page}
          type="button"
          className={`grid size-8 place-items-center rounded-md tabular-nums ${
            page === 2
              ? "bg-[var(--admin-nav-active)] text-foreground"
              : "hover:bg-[var(--admin-surface-hover)]"
          }`}
        >
          {page}
        </button>
      ))}
      <button type="button" className="grid size-8 place-items-center rounded-md hover:bg-[var(--admin-surface-hover)]" aria-label="Next page">
        »
      </button>
      <span className="ml-2 text-xs">1–4 of 12</span>
    </div>
  );
}

export function ShowcaseAttentionRow() {
  return (
    <ul className="w-full max-w-md divide-y divide-[var(--admin-border)] rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-sm">
      <li className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--admin-surface-hover)]">
        <span className="mt-1 size-2 shrink-0 rounded-full bg-[var(--admin-warn)]" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">Letter waiting on you</p>
          <p className="text-xs text-muted">Outreach to Quantum Innovations · 2h ago</p>
        </div>
        <StatusPill tone="warn">Urgent</StatusPill>
      </li>
      <li className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--admin-surface-hover)]">
        <span className="mt-1 size-2 shrink-0 rounded-full bg-accent" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">Paystack link opened</p>
          <p className="text-xs text-muted">Retainer — Dec · yesterday</p>
        </div>
      </li>
    </ul>
  );
}

export function ShowcaseMarcSurfaces() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-lg border border-white/10 bg-[#171717] p-3 text-left shadow-sm">
        <div className="flex items-center gap-2">
          <MiniSpark />
          <p className="line-clamp-2 text-sm text-[#ececec]">What follow-ups are due this week?</p>
        </div>
      </div>
      <div className="rounded-lg border border-white/10 bg-[#1a1a1a] px-3 py-2 text-[13px] text-[#f5f5f5]">
        Summarise open threads for me.
      </div>
      <p className="text-center text-[10px] text-muted">Agent surfaces use fixed dark tokens on admin canvas</p>
    </div>
  );
}

function MiniSpark() {
  const rays = ["#fb7185", "#e879f9", "#818cf8", "#fbbf24"];
  return (
    <svg viewBox="0 0 64 64" className="size-4 shrink-0" aria-hidden>
      {rays.map((color, index) => (
        <rect
          key={color}
          x="28.5"
          y="6"
          width="7"
          height="20"
          rx="3.5"
          fill={color}
          transform={`rotate(${index * 90} 32 32)`}
        />
      ))}
    </svg>
  );
}

export function ShowcaseToastStatic() {
  return (
    <div className="w-full max-w-xs rounded-xl border border-emerald-900/60 bg-emerald-950/95 px-4 py-3 text-sm text-emerald-100 shadow-lg backdrop-blur-md">
      Copied to clipboard
    </div>
  );
}

const GROUPED = [
  { label: "Mon", a: 40, b: 28 },
  { label: "Tue", a: 52, b: 35 },
  { label: "Wed", a: 48, b: 44 },
];

export function ShowcaseGroupedBarChart() {
  return (
    <div className="w-full max-w-sm rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3">
      <p className="text-[11px] font-medium text-muted">Event volume</p>
      <div className="mt-3 flex h-24 items-end justify-between gap-2">
        {GROUPED.map((row) => (
          <div key={row.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              <span className="w-2 rounded-sm bg-accent/90" style={{ height: `${row.a}%` }} />
              <span className="w-2 rounded-sm bg-accent/40" style={{ height: `${row.b}%` }} />
            </div>
            <span className="text-[10px] text-muted">{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const STACKED = [
  { label: "W1", parts: [30, 22, 18] },
  { label: "W2", parts: [24, 28, 20] },
  { label: "W3", parts: [18, 32, 26] },
];
const STACK_COLORS = ["bg-accent", "bg-accent/60", "bg-accent/30"];

export function ShowcaseStackedBarChart() {
  return (
    <div className="w-full max-w-sm rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3">
      <p className="text-[11px] font-medium text-muted">Revenue by channel</p>
      <div className="mt-3 flex h-28 items-end justify-between gap-3">
        {STACKED.map((row) => (
          <div key={row.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-5 flex-col-reverse overflow-hidden rounded-sm">
              {row.parts.map((h, i) => (
                <span key={i} className={`${STACK_COLORS[i]} w-full`} style={{ height: `${h}%` }} />
              ))}
            </div>
            <span className="text-[10px] text-muted">{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const LINE_POINTS = [12, 18, 14, 22, 28, 24, 32];
const LINE_PATH = LINE_POINTS.map((y, i) => `${i === 0 ? "M" : "L"}${(i / (LINE_POINTS.length - 1)) * 100} ${100 - y}`).join(" ");

export function ShowcaseLineAreaChart() {
  return (
    <div className="w-full max-w-sm rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3">
      <p className="text-[11px] font-medium text-muted">Audience trend</p>
      <svg viewBox="0 0 100 100" className="mt-2 h-24 w-full" preserveAspectRatio="none" aria-hidden>
        <path d={`${LINE_PATH} L 100 100 L 0 100 Z`} className="fill-accent/20" />
        <path d={LINE_PATH} fill="none" className="stroke-accent" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

export function ShowcasePageHeader() {
  return (
    <div className="w-full max-w-md space-y-2 border-b border-[var(--admin-border)] pb-3">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">Payment links</h2>
        <button type="button" className={`${ADMIN_BTN_PRIMARY} !min-h-7 !px-2.5 text-xs`}>
          New link
        </button>
      </div>
      <p className="text-xs leading-relaxed text-muted">Links clients can pay without an invoice thread.</p>
    </div>
  );
}

export function ShowcaseSubNav() {
  return (
    <nav className="flex w-full max-w-md gap-3 border-b border-[var(--admin-border)] text-xs">
      {[
        { label: "Overview", active: true },
        { label: "Inbox", active: false },
        { label: "Settings", active: false },
      ].map((tab) => (
        <span
          key={tab.label}
          className={`-mb-px border-b-2 px-1 py-2 ${
            tab.active
              ? "border-accent text-foreground"
              : "border-transparent text-muted"
          }`}
        >
          {tab.label}
        </span>
      ))}
    </nav>
  );
}

export function ShowcaseFilterChips() {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {["All", "Cards", "Charts"].map((label, i) => (
        <span
          key={label}
          className={`rounded-full border px-2.5 py-1 text-[11px] ${
            i === 0
              ? "border-[var(--admin-border)] bg-[var(--admin-nav-active)] text-foreground"
              : "border-transparent text-muted"
          }`}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

export function ShowcaseDialogShell() {
  return (
    <div className="relative w-full max-w-xs rounded-lg border border-[var(--admin-border)] bg-black/40 p-4">
      <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-3 shadow-xl">
        <p className="text-sm font-semibold text-foreground">Archive thread?</p>
        <p className="mt-1 text-xs text-muted">You can still find it under Previous chats.</p>
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" className={`${ADMIN_BTN_GHOST} !min-h-7 text-xs`}>
            Cancel
          </button>
          <button type="button" className={`${ADMIN_BTN_PRIMARY} !min-h-7 text-xs`}>
            Archive
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShowcaseSkeletonCard() {
  return (
    <div className="w-full max-w-xs animate-pulse rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div className="h-3 w-24 rounded bg-[var(--admin-canvas)]" />
      <div className="mt-3 h-8 w-16 rounded bg-[var(--admin-canvas)]" />
      <div className="mt-2 h-2 w-full max-w-[12rem] rounded bg-[var(--admin-canvas)]" />
    </div>
  );
}