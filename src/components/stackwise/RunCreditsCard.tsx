"use client";

import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import "./run-credits-card.css";

export type RunCreditsAgentIcon = "rocket" | "database" | "headset" | "file" | "stack";

export type RunCreditsAgentRow = {
  id: string;
  name: string;
  icon?: RunCreditsAgentIcon;
  runs: number;
  credits: number;
  /** 0–100 */
  sharePercent: number;
};

export type RunCreditsCardProps = {
  title?: string;
  planLabel?: string;
  cycleLabel?: string;
  dayOfCycle?: number;
  cycleDays?: number;
  /** 0–100 — share of credits used this cycle */
  usedPercent?: number;
  creditsLeft?: number;
  creditsTotal?: number;
  creditsUsed?: number;
  creditsPace?: number;
  agents?: RunCreditsAgentRow[];
  usageSectionLabel?: string;
  usagePeriodLabel?: string;
  onBuyCredits?: () => void;
  onAutoTopUp?: () => void;
  className?: string;
};

const DEFAULT_AGENTS: RunCreditsAgentRow[] = [
  { id: "deploy", name: "deploy-agent", icon: "rocket", runs: 1284, credits: 21400, sharePercent: 31 },
  { id: "sync", name: "data-sync", icon: "database", runs: 2960, credits: 17900, sharePercent: 26 },
  { id: "support", name: "support-assistant", icon: "headset", runs: 3410, credits: 14260, sharePercent: 21 },
  { id: "invoice", name: "invoice-processor", icon: "file", runs: 1120, credits: 9800, sharePercent: 14 },
  { id: "other", name: "3 other agents", icon: "stack", runs: 640, credits: 4800, sharePercent: 7 },
];

function clampPercent(n: number): number {
  return Math.max(0, Math.min(100, n));
}

function formatCredits(n: number): string {
  return n.toLocaleString();
}

export function RunCreditsCard({
  title = "Run credits",
  planLabel = "Team plan",
  cycleLabel = "Nov 1 to Nov 30",
  dayOfCycle = 26,
  cycleDays = 30,
  usedPercent = 68,
  creditsLeft = 31840,
  creditsTotal = 100000,
  creditsUsed = 68160,
  creditsPace = 78648,
  agents = DEFAULT_AGENTS,
  usageSectionLabel = "Usage by agent",
  usagePeriodLabel = "this cycle",
  onBuyCredits,
  onAutoTopUp,
  className = "",
}: RunCreditsCardProps) {
  const used = clampPercent(usedPercent);
  const subtitle = `${planLabel}, cycle ${cycleLabel}`;

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[0_1px_2px_rgb(0_0_0/0.04),var(--admin-panel-inset)] ${className}`}
    >
      <div className="border-b border-[var(--admin-border)] p-5 sm:p-6 sm:pb-5">
        <header className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md border border-[var(--admin-border)] bg-[color-mix(in_srgb,var(--admin-focus)_10%,var(--admin-canvas))] text-[var(--admin-focus)]">
              <BoltIcon />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
              <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
            </div>
          </div>
          <span className="sw-run-credits-badge shrink-0 px-2.5 py-1 text-xs font-semibold tabular-nums">
            Day {dayOfCycle} of {cycleDays}
          </span>
        </header>

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
          <CreditsDonut usedPercent={used} className="mx-auto sm:mx-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-muted">Credits left</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[1.65rem]">
              {formatCredits(creditsLeft)}
              <span className="text-base font-medium text-muted"> of {formatCredits(creditsTotal)}</span>
            </p>
            <p className="mt-1.5 text-sm leading-snug text-muted">
              <span className="font-medium tabular-nums text-foreground">{formatCredits(creditsUsed)}</span> used so far,
              on pace for{" "}
              <span className="font-medium tabular-nums text-foreground">{formatCredits(creditsPace)}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="sw-run-credits-buy inline-flex min-h-9 items-center gap-1.5 px-4 text-sm" onClick={onBuyCredits}>
                <PlusIcon />
                Buy credits
              </button>
              <button
                type="button"
                className={`${ADMIN_BTN_SECONDARY} min-h-9 gap-1.5`}
                onClick={onAutoTopUp}
              >
                <RefreshIcon />
                Auto top-up
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 sm:pt-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
          <span>{usageSectionLabel}</span>
          <span className="font-medium normal-case tracking-normal">{usagePeriodLabel}</span>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="sw-run-credits-table w-full min-w-[18rem] border-collapse">
            <thead>
              <tr className="text-left text-[11px] font-medium text-muted">
                <th scope="col" className="pb-2.5 pr-3 font-medium">
                  Agent
                </th>
                <th scope="col" className="w-[4.5rem] pb-2.5 pr-3 text-right font-medium tabular-nums">
                  Runs
                </th>
                <th scope="col" className="w-[4.75rem] pb-2.5 pr-3 text-right font-medium tabular-nums">
                  Credits
                </th>
                <th scope="col" className="min-w-[6.5rem] pb-2.5 font-medium">
                  Share
                </th>
              </tr>
            </thead>
            <tbody>
              {agents.map((row) => (
                <tr key={row.id} className="border-t border-[var(--admin-border)]">
                  <td className="py-2.5 pr-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AgentIconBadge name={row.icon ?? "stack"} />
                      <span className="truncate text-sm font-medium text-foreground">{row.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-right text-sm tabular-nums text-foreground">
                    {formatCredits(row.runs)}
                  </td>
                  <td className="py-2.5 pr-3 text-right text-sm tabular-nums text-foreground">
                    {formatCredits(row.credits)}
                  </td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="sw-run-credits-share-track h-1.5 min-w-[3rem] flex-1 overflow-hidden">
                        <span
                          className="sw-run-credits-share-fill block h-full"
                          style={{ width: `${clampPercent(row.sharePercent)}%` }}
                        />
                      </span>
                      <span className="w-8 shrink-0 text-right text-xs font-semibold tabular-nums text-muted">
                        {row.sharePercent}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  );
}

function CreditsDonut({ usedPercent, className = "" }: { usedPercent: number; className?: string }) {
  const size = 92;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const fill = (clampPercent(usedPercent) / 100) * c;

  return (
    <div className={`relative grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="sw-run-credits-donut-track"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className="sw-run-credits-donut-fill"
          strokeDasharray={`${fill} ${c - fill}`}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-semibold tabular-nums leading-none text-foreground">{usedPercent}%</span>
        <span className="mt-0.5 text-[10px] font-medium text-muted">used</span>
      </div>
    </div>
  );
}

function AgentIconBadge({ name }: { name: RunCreditsAgentIcon }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-[var(--admin-border)] bg-[var(--admin-canvas)] text-muted">
      <AgentIcon name={name} />
    </span>
  );
}

function AgentIcon({ name }: { name: RunCreditsAgentIcon }) {
  switch (name) {
    case "rocket":
      return <RocketIcon />;
    case "database":
      return <DatabaseIcon />;
    case "headset":
      return <HeadsetIcon />;
    case "file":
      return <FileIcon />;
    default:
      return <StackIcon />;
  }
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="currentColor" aria-hidden>
      <path d="M11.2 2.5 5.5 11h4.3l-.8 6.5L14.5 9h-4.3l1-6.5Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M12.5 2.5v3h-3M3.5 13.5v-3h3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.25 6.25A4.75 4.75 0 0 1 12 5.5M11.75 9.75A4.75 4.75 0 0 1 4 10.5" strokeLinecap="round" />
    </svg>
  );
}

function RocketIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <path d="M8 2.5s3 2 3 5.5-1.5 5-3 6-3-2.5-3-6 3-5.5 3-5.5Z" />
      <circle cx="8" cy="8" r="1.25" fill="currentColor" stroke="none" />
      <path d="M5.5 10.5 4 13M10.5 10.5 12 13" strokeLinecap="round" />
    </svg>
  );
}

function DatabaseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <ellipse cx="8" cy="4.25" rx="5" ry="1.75" />
      <path d="M3 4.25v7.5c0 .97 2.24 1.75 5 1.75s5-.78 5-1.75v-7.5" />
      <path d="M3 8c0 .97 2.24 1.75 5 1.75s5-.78 5-1.75" />
    </svg>
  );
}

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <path d="M3.5 9.5V7a4.5 4.5 0 0 1 9 0v2.5" />
      <rect x="2.5" y="8.5" width="2.25" height="3.5" rx="0.75" />
      <rect x="11.25" y="8.5" width="2.25" height="3.5" rx="0.75" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <path d="M5 2.5h4.5L12.5 5.5V13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" />
      <path d="M9 2.5V6h3.5" />
    </svg>
  );
}

function StackIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <path d="M8 2.75 13 5.25v5.5L8 13.25 3 10.75V5.25l5-2.5Z" />
      <path d="M8 8 13 5.25M8 8 3 5.25M8 8v5.25" />
    </svg>
  );
}