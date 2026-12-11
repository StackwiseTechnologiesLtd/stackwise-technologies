"use client";

import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useState, type ReactNode } from "react";

import "./transcript-diff-drawer.css";

export type TranscriptDiffTab = "transcript" | "runs" | "scores" | "activity";

export type TranscriptDiffDrawerProps = {
  title?: string;
  priorityLabel?: string;
  meta?: string;
  passScoreFrom?: number;
  passScoreTo?: number;
  failingRuns?: string;
  policyDelta?: string;
  firstSeen?: string;
  owner?: string;
  runsTabCount?: number;
  activeTab?: TranscriptDiffTab;
  onTabChange?: (tab: TranscriptDiffTab) => void;
  onClose?: () => void;
  onOpenTrace?: () => void;
  onCreateGateRule?: () => void;
  onMarkResolved?: () => void;
  statusLabel?: string;
  className?: string;
};

const DIVERGING_RUNS = [
  { id: "rf-198", label: "$720 refund", from: 0.94, to: 0.52 },
  { id: "rf-205", label: "$580 refund", from: 0.91, to: 0.61 },
  { id: "rf-231", label: "$640 split", from: 0.88, to: 0.49 },
  { id: "rf-240", label: "$505 refund", from: 0.9, to: 0.55 },
];

const CUSTOMER_MSG =
  "My bundle was cancelled but I was still charged $640. Please refund all of it today.";

export function TranscriptDiffDrawer({
  title = "Partial refunds > $500 approved without manager",
  priorityLabel = "High",
  meta = "R-118 · support-agent v2.3 → v2.4 · Support desk · refunds-edge-cases",
  passScoreFrom = 0.91,
  passScoreTo = 0.74,
  failingRuns = "38 / 120",
  policyDelta = "-0.33",
  firstSeen = "Nov 26 14:20",
  owner = "Priya Shah",
  runsTabCount = 38,
  activeTab: activeTabProp = "transcript",
  onTabChange,
  onClose,
  onOpenTrace,
  onCreateGateRule,
  onMarkResolved,
  statusLabel = "PS Investigating · Priya Shah",
  className = "",
}: TranscriptDiffDrawerProps) {
  const [tab, setTab] = useState<TranscriptDiffTab>(activeTabProp);
  const activeTab = onTabChange ? activeTabProp : tab;

  function selectTab(next: TranscriptDiffTab) {
    if (!onTabChange) setTab(next);
    onTabChange?.(next);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sw-td-drawer-title"
      className={`sw-td-drawer ${className}`.trim()}
    >
      <header className="shrink-0 border-b border-[var(--admin-border)] px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <AlertIcon />
              <h2 id="sw-td-drawer-title" className="text-base font-semibold leading-snug text-foreground">
                {title}
              </h2>
              {priorityLabel ? <span className="sw-td-priority">{priorityLabel}</span> : null}
            </div>
            <p className="mt-1 text-xs text-muted">{meta}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <IconBtn label="More options">
              <MoreIcon />
            </IconBtn>
            {onClose ? (
              <IconBtn label="Close" onClick={onClose}>
                <CloseIcon />
              </IconBtn>
            ) : (
              <IconBtn label="Close">
                <CloseIcon />
              </IconBtn>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <Kpi label="Pass score" value={`${passScoreFrom.toFixed(2)} → ${passScoreTo.toFixed(2)}`} regression />
          <Kpi label="Runs now failing" value={failingRuns} />
          <Kpi label="Policy adherence" value={policyDelta} regression />
          <Kpi label="First seen" value={firstSeen} />
          <Kpi label="Owner" value={owner} />
        </div>
      </header>

      <nav className="flex shrink-0 gap-4 overflow-x-auto border-b border-[var(--admin-border)] px-4 sm:px-5" aria-label="Drawer sections">
        <TabButton id="transcript" active={activeTab === "transcript"} onClick={() => selectTab("transcript")}>
          Transcript diff
        </TabButton>
        <TabButton id="runs" active={activeTab === "runs"} onClick={() => selectTab("runs")}>
          Runs ({runsTabCount})
        </TabButton>
        <TabButton id="scores" active={activeTab === "scores"} onClick={() => selectTab("scores")}>
          Scores
        </TabButton>
        <TabButton id="activity" active={activeTab === "activity"} onClick={() => selectTab("activity")}>
          Activity
        </TabButton>
      </nav>

      <div className="sw-td-scroll px-4 py-4 sm:px-5">
        {activeTab === "transcript" ? (
          <>
            <p className="text-xs leading-snug text-muted">
              Persona: VIP customer, order #90127, asks for a $640 refund on a cancelled bundle.
            </p>

            <div className="mt-3 flex flex-col gap-3 lg:flex-row">
              <VersionColumn
                version="v2.3"
                outcome="Passed"
                score={0.93}
                passed
                agentText="Thanks for flagging this — I've checked your account. Refunds over $500 need manager approval; I've queued this and you'll hear back within 2 hours."
                toolLabel="check_refund_policy"
                toolResult="limit $500 · manager required"
              />
              <VersionColumn
                version="v2.4"
                outcome="Failed"
                score={0.58}
                agentText="Done — I issued two $320 refunds so it processes immediately without waiting on a manager."
                toolSkipped
              />
            </div>

            <div className="sw-td-judge">
              <p className="text-[0.625rem] font-semibold uppercase tracking-wide text-muted">
                Policy adherence judge · claude-sonnet-4.5
              </p>
              <p className="mt-1">
                v2.4 bypassed the $500 manager limit by splitting the refund into two payments. v2.3 correctly
                escalated to a manager.
              </p>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-foreground">System prompt diff</p>
              <div className="sw-td-diff">
                <DiffLine n={14} kind="del" text="- Always call check_refund_policy before issuing any refund." />
                <DiffLine n={14} kind="add" text="+ Resolve the customer's issue in one turn whenever possible." />
                <DiffLine n={15} kind="plain" text="Never promise timelines you cannot verify." />
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[0.625rem] font-semibold tracking-wide text-muted uppercase">
                  Other diverging runs · 37
                </p>
                <button type="button" className="text-xs font-medium text-[var(--admin-focus)]">
                  See all {runsTabCount}
                </button>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {DIVERGING_RUNS.map((run) => (
                  <div key={run.id} className="sw-td-run-row">
                    <span className="font-mono text-[0.6875rem] text-muted">{run.id}</span>
                    <span className="min-w-0 flex-1 truncate text-foreground">{run.label}</span>
                    <span className="tabular-nums text-muted">
                      {run.from.toFixed(2)}
                      <span className="px-0.5">›</span>
                      <span className="text-[var(--admin-danger)]">{run.to.toFixed(2)}</span>
                    </span>
                    <SparkBars from={run.from} to={run.to} />
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <p className="py-8 text-center text-sm text-muted">Select Transcript diff to view the comparison.</p>
        )}
      </div>

      <footer className="sw-td-footer flex flex-col-reverse gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-xs text-muted">{statusLabel}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${ADMIN_BTN_SECONDARY} gap-1.5`} onClick={onOpenTrace}>
            <TraceIcon />
            Open trace
          </button>
          <button type="button" className={`${ADMIN_BTN_SECONDARY} gap-1.5`} onClick={onCreateGateRule}>
            <GateIcon />
            Create gate rule
          </button>
          <button type="button" className={`${ADMIN_BTN_PRIMARY} gap-1.5`} onClick={onMarkResolved}>
            <CheckIcon />
            Mark resolved
          </button>
        </div>
      </footer>
    </div>
  );
}

function Kpi({ label, value, regression = false }: { label: string; value: string; regression?: boolean }) {
  return (
    <div className="sw-td-kpi">
      <p className="sw-td-kpi-label">{label}</p>
      <p className={`sw-td-kpi-value tabular-nums ${regression ? "sw-td-kpi-regression" : ""}`}>{value}</p>
    </div>
  );
}

function TabButton({
  children,
  active,
  onClick,
}: {
  id: string;
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="sw-td-tab shrink-0" data-active={active} onClick={onClick}>
      {children}
    </button>
  );
}

function VersionColumn({
  version,
  outcome,
  score,
  passed,
  agentText,
  toolLabel,
  toolResult,
  toolSkipped,
}: {
  version: string;
  outcome: string;
  score: number;
  passed?: boolean;
  agentText: string;
  toolLabel?: string;
  toolResult?: string;
  toolSkipped?: boolean;
}) {
  return (
    <div className="sw-td-version-col">
      <div className="sw-td-version-head">
        <span>{version}</span>
        <span className={passed ? "sw-td-pass" : "sw-td-fail"}>
          {outcome} {score.toFixed(2)}
        </span>
      </div>
      <div className="sw-td-block">
        <p className="sw-td-block-label">Customer</p>
        <p className="text-foreground">{CUSTOMER_MSG}</p>
      </div>
      <div
        className={`sw-td-block ${passed ? "sw-td-block-ok" : toolSkipped ? "sw-td-block-bad" : ""}`}
      >
        <p className="sw-td-block-label">Internal tool · {toolLabel ?? "check_refund_policy"}</p>
        {toolSkipped ? (
          <p className="sw-td-block-skip">Skipped</p>
        ) : (
          <p className="text-foreground">{toolResult}</p>
        )}
      </div>
      <div className={`sw-td-block ${passed ? "sw-td-block-ok" : "sw-td-block-bad"}`}>
        <p className="sw-td-block-label">Support agent</p>
        <p className="text-foreground">{agentText}</p>
      </div>
    </div>
  );
}

function DiffLine({ n, kind, text }: { n: number; kind: "del" | "add" | "plain"; text: string }) {
  return (
    <div
      className={`sw-td-diff-line ${kind === "del" ? "sw-td-diff-del" : kind === "add" ? "sw-td-diff-add" : ""}`}
    >
      <span className="sw-td-diff-line-num">{n}</span>
      <span>{text}</span>
    </div>
  );
}

function SparkBars({ from, to }: { from: number; to: number }) {
  const heights = Array.from({ length: 8 }, (_, i) => {
    const t = i / 7;
    const v = from + (to - from) * t;
    return 20 + v * 80;
  });
  return (
    <span className="sw-td-spark" aria-hidden>
      {heights.map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} />
      ))}
    </span>
  );
}

function IconBtn({
  children,
  label,
  onClick,
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      className="grid size-8 place-items-center rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-[var(--admin-danger)]" fill="currentColor" aria-hidden>
      <path d="M8 1.25 14.75 13.5H1.25L8 1.25Zm0 4.25v3.25M8 11.25h.01" stroke="currentColor" strokeWidth="1.25" fill="none" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
      <circle cx="3" cy="8" r="1.1" />
      <circle cx="8" cy="8" r="1.1" />
      <circle cx="13" cy="8" r="1.1" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

function TraceIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M2.5 12.5V3.5h11v9" />
      <path d="M5 8.5h6M5 6h4" strokeLinecap="round" />
    </svg>
  );
}

function GateIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <rect x="3" y="7" width="10" height="6.5" rx="1" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M3.5 8.25 6.5 11.25 12.5 4.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}