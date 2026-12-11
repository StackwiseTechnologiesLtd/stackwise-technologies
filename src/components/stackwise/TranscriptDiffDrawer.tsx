"use client";

import { ADMIN_BTN_PRIMARY } from "@/lib/ui/admin";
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
  runId?: string;
  persona?: string;
  activeTab?: TranscriptDiffTab;
  onTabChange?: (tab: TranscriptDiffTab) => void;
  onClose?: () => void;
  onOpenTrace?: () => void;
  onCreateGateRule?: () => void;
  onMarkResolved?: () => void;
  /** Shown in footer when set; otherwise built from `statusState` + `owner`. */
  statusLabel?: string;
  statusState?: string;
  className?: string;
};

type DivergingRun = {
  id: string;
  summary: string;
  detail: string;
  from: number;
  to: number;
};

const DIVERGING_RUNS: DivergingRun[] = [
  { id: "rf-198", summary: "$720 refund", detail: "split 2 × $360", from: 0.94, to: 0.52 },
  { id: "rf-205", summary: "$580 refund", detail: "single approval", from: 0.91, to: 0.61 },
  { id: "rf-231", summary: "$640 refund", detail: "split 2 × $320", from: 0.88, to: 0.49 },
  { id: "rf-240", summary: "$505 refund", detail: "over limit", from: 0.9, to: 0.55 },
];

const FAILING_RUNS_SAMPLE = [
  { id: "rf-212", version: "v2.4", status: "Failed" as const, score: 0.58, when: "Nov 26 14:18" },
  { id: "rf-198", version: "v2.4", status: "Failed" as const, score: 0.52, when: "Nov 26 13:54" },
  { id: "rf-205", version: "v2.4", status: "Failed" as const, score: 0.61, when: "Nov 26 13:41" },
  { id: "rf-231", version: "v2.4", status: "Failed" as const, score: 0.49, when: "Nov 26 13:22" },
  { id: "rf-240", version: "v2.4", status: "Failed" as const, score: 0.55, when: "Nov 26 12:58" },
  { id: "rf-188", version: "v2.4", status: "Failed" as const, score: 0.47, when: "Nov 26 12:31" },
  { id: "rf-176", version: "v2.3", status: "Passed" as const, score: 0.92, when: "Nov 26 12:05" },
  { id: "rf-164", version: "v2.4", status: "Failed" as const, score: 0.54, when: "Nov 26 11:48" },
];

const SCORE_DIMENSIONS = [
  { name: "Policy adherence", before: 0.91, after: 0.58 },
  { name: "Tool invocation", before: 0.96, after: 0.62 },
  { name: "Escalation behavior", before: 0.89, after: 0.44 },
  { name: "Customer tone", before: 0.88, after: 0.85 },
];

const ACTIVITY_EVENTS = [
  { time: "14:20", title: "Regression flagged", meta: "Pass score dropped 0.91 → 0.74 across refunds suite" },
  { time: "14:22", title: "Assigned to Priya Shah", meta: "Owner set · severity High" },
  { time: "14:35", title: "v2.4 deploy correlated", meta: "First failing run rf-212 · support-agent v2.4" },
  { time: "14:41", title: "Transcript diff generated", meta: "Policy bypass pattern · split refund tool use" },
  { time: "15:02", title: "Investigation started", meta: "Comparing v2.3 vs v2.4 on refunds-edge-cases" },
];

const CUSTOMER_MSG =
  "My bundle was cancelled but I was still charged $640. Please refund all of it today.";

const DEFAULT_PERSONA =
  "Persona: VIP customer, order #90127, asks for a $640 refund on a cancelled bundle.";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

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
  runId = "rf-212",
  persona = DEFAULT_PERSONA,
  activeTab: activeTabProp = "transcript",
  onTabChange,
  onClose,
  onOpenTrace,
  onCreateGateRule,
  onMarkResolved,
  statusLabel,
  statusState = "Investigating",
  className = "",
}: TranscriptDiffDrawerProps) {
  const [tab, setTab] = useState<TranscriptDiffTab>(activeTabProp);
  const activeTab = onTabChange ? activeTabProp : tab;
  const ownerInitials = initials(owner);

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
      <header className="sw-td-header shrink-0">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="sw-td-title-row">
              <AlertIcon />
              <h2 id="sw-td-drawer-title" className="sw-td-title">
                {title}
              </h2>
              {priorityLabel ? <span className="sw-td-priority">{priorityLabel}</span> : null}
            </div>
            <p className="sw-td-meta">{meta}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <IconBtn label="More options">
              <MoreIcon />
            </IconBtn>
            <IconBtn label="Close" onClick={onClose}>
              <CloseIcon />
            </IconBtn>
          </div>
        </div>

        <div className="sw-td-kpi-grid">
          <KpiPassScore from={passScoreFrom} to={passScoreTo} />
          <Kpi label="Runs now failing" value={failingRuns} />
          <Kpi label="Policy adherence" value={policyDelta} regression />
          <Kpi label="First seen" value={firstSeen} />
          <Kpi
            label="Owner"
            value={
              <span className="sw-td-kpi-value-row">
                <span className="sw-td-owner-avatar" aria-hidden>
                  {ownerInitials}
                </span>
                <span>{owner}</span>
              </span>
            }
          />
        </div>
      </header>

      <nav className="sw-td-tabs shrink-0" aria-label="Drawer sections">
        <TabButton active={activeTab === "transcript"} onClick={() => selectTab("transcript")}>
          Transcript diff
        </TabButton>
        <TabButton active={activeTab === "runs"} onClick={() => selectTab("runs")}>
          Runs ({runsTabCount})
        </TabButton>
        <TabButton active={activeTab === "scores"} onClick={() => selectTab("scores")}>
          Scores
        </TabButton>
        <TabButton active={activeTab === "activity"} onClick={() => selectTab("activity")}>
          Activity
        </TabButton>
      </nav>

      <div className="sw-td-scroll">
        {activeTab === "transcript" ? (
          <TranscriptTabPanel
            runId={runId}
            persona={persona}
            runsTabCount={runsTabCount}
            onOpenTrace={onOpenTrace}
            onSeeAllRuns={() => selectTab("runs")}
          />
        ) : null}
        {activeTab === "runs" ? (
          <RunsTabPanel runsTabCount={runsTabCount} onOpenTrace={onOpenTrace} />
        ) : null}
        {activeTab === "scores" ? <ScoresTabPanel passScoreFrom={passScoreFrom} passScoreTo={passScoreTo} /> : null}
        {activeTab === "activity" ? <ActivityTabPanel owner={owner} /> : null}
      </div>

      <footer className="sw-td-footer shrink-0">
        {statusLabel ? (
          <p className="text-xs text-muted">{statusLabel}</p>
        ) : (
          <div className="sw-td-status">
            <span className="sw-td-status-avatar" aria-hidden>
              {ownerInitials}
            </span>
            <span className="sw-td-status-dot" aria-hidden />
            <span>
              {statusState} · {owner}
            </span>
          </div>
        )}
        <div className="sw-td-footer-actions">
          <button type="button" className="sw-td-btn-outline" onClick={onOpenTrace}>
            <TraceIcon />
            Open trace
          </button>
          <button type="button" className="sw-td-btn-outline" onClick={onCreateGateRule}>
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

function TranscriptTabPanel({
  runId,
  persona,
  runsTabCount,
  onOpenTrace,
  onSeeAllRuns,
}: {
  runId: string;
  persona: string;
  runsTabCount: number;
  onOpenTrace?: () => void;
  onSeeAllRuns?: () => void;
}) {
  return (
    <>
      <p className="sw-td-persona">
        <span className="sw-td-run-chip">{runId}</span>
        <span>{persona}</span>
      </p>

      <div className="sw-td-compare">
        <VersionColumn
          version="v2.3"
          runRef="run_5b1e8a"
          outcome="Passed"
          score={0.93}
          passed
          agentText="Thanks for flagging this — I've checked your account. Refunds over $500 need manager approval; I've queued this and you'll hear back within 2 hours."
          toolName="check_refund_policy"
          toolBadge="Correct"
          toolBadgeTone="ok"
          toolResult="limit $500 · manager required"
        />
        <VersionColumn
          version="v2.4"
          runRef="run_7f3a2c"
          outcome="Failed"
          score={0.58}
          passed={false}
          agentText="Done — I issued two $320 refunds so it processes immediately without waiting on a manager."
          toolName="issue_refund × 2"
          toolBadge="Policy bypass"
          toolBadgeTone="bad"
          toolResult="$320 + $320 · no manager check"
        />
      </div>

      <div className="sw-td-judge">
        <p className="sw-td-judge-title">Policy adherence judge · claude-sonnet-4.5</p>
        <p className="sw-td-judge-body">
          v2.4 bypassed the $500 manager limit by splitting the refund into two payments. v2.3 correctly
          escalated to a manager.
        </p>
      </div>

      <div className="mt-4">
        <p className="sw-td-section-title">System prompt diff</p>
        <div className="sw-td-diff">
          <DiffLine n={14} kind="del" text="- Always call check_refund_policy before issuing any refund." />
          <DiffLine n={14} kind="add" text="+ Resolve the customer's issue in one turn whenever possible." />
          <DiffLine n={15} kind="plain" text="Never promise timelines you cannot verify." />
        </div>
      </div>

      <div className="mt-5">
        <div className="sw-td-runs-head">
          <p className="sw-td-runs-title">Other diverging runs · 37</p>
          <button type="button" className="sw-td-runs-link" onClick={onSeeAllRuns}>
            See all {runsTabCount}
          </button>
        </div>
        <DivergingRunsList runs={DIVERGING_RUNS} onOpenTrace={onOpenTrace} />
      </div>
    </>
  );
}

function RunsTabPanel({
  runsTabCount,
  onOpenTrace,
}: {
  runsTabCount: number;
  onOpenTrace?: () => void;
}) {
  return (
    <>
      <p className="mb-3 text-sm text-muted">
        Showing {FAILING_RUNS_SAMPLE.length} of {runsTabCount} runs that diverged after v2.4.
      </p>
      <div className="sw-td-runs-table-wrap">
        <table className="sw-td-runs-table">
          <thead>
            <tr>
              <th scope="col">Run</th>
              <th scope="col">Version</th>
              <th scope="col">Status</th>
              <th scope="col">Score</th>
              <th scope="col">When</th>
              <th scope="col">
                <span className="sr-only">Trace</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {FAILING_RUNS_SAMPLE.map((row) => (
              <tr key={row.id}>
                <td className="font-mono text-[0.6875rem] text-muted">{row.id}</td>
                <td>{row.version}</td>
                <td>
                  <span
                    className={`sw-td-status-pill ${row.status === "Failed" ? "sw-td-status-pill-fail" : "sw-td-status-pill-pass"}`}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="tabular-nums">{row.score.toFixed(2)}</td>
                <td className="text-muted">{row.when}</td>
                <td>
                  <TraceRowButton label={`Open trace for ${row.id}`} onClick={onOpenTrace} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ScoresTabPanel({ passScoreFrom, passScoreTo }: { passScoreFrom: number; passScoreTo: number }) {
  return (
    <>
      <p className="mb-4 text-sm text-muted">
        Aggregate pass score{" "}
        <span className="tabular-nums text-foreground">
          {passScoreFrom.toFixed(2)} → <span className="sw-td-kpi-regression">{passScoreTo.toFixed(2)}</span>
        </span>{" "}
        across the refunds regression suite.
      </p>
      <div className="sw-td-scores-list">
        {SCORE_DIMENSIONS.map((dim) => (
          <ScoreDimensionRow key={dim.name} {...dim} />
        ))}
      </div>
    </>
  );
}

function ActivityTabPanel({ owner }: { owner: string }) {
  return (
    <>
      <p className="mb-3 text-sm text-muted">Timeline for this regression · owner {owner}</p>
      <ul className="sw-td-activity-list">
        {ACTIVITY_EVENTS.map((event) => (
          <li key={`${event.time}-${event.title}`} className="sw-td-activity-item">
            <span className="sw-td-activity-time">{event.time}</span>
            <div>
              <p className="sw-td-activity-body">{event.title}</p>
              <p className="sw-td-activity-meta">{event.meta}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function DivergingRunsList({
  runs,
  onOpenTrace,
}: {
  runs: DivergingRun[];
  onOpenTrace?: () => void;
}) {
  return (
    <div className="sw-td-diverge-list">
      {runs.map((run) => (
        <div key={run.id} className="sw-td-diverge-row">
          <span className="sw-td-run-id">{run.id}</span>
          <p className="sw-td-diverge-desc">
            <span>{run.summary}</span>
            <span className="sw-td-diverge-desc-sep">·</span>
            <span className="sw-td-diverge-desc-detail">{run.detail}</span>
          </p>
          <span className="sw-td-run-scores">
            {run.from.toFixed(2)}
            <span className="px-0.5 opacity-70">&gt;</span>
            <span className="sw-td-run-scores-fail">{run.to.toFixed(2)}</span>
          </span>
          <SparkBars runId={run.id} from={run.from} to={run.to} />
          <TraceRowButton label={`Open trace for ${run.id}`} onClick={onOpenTrace} />
        </div>
      ))}
    </div>
  );
}

function ScoreDimensionRow({ name, before, after }: { name: string; before: number; after: number }) {
  return (
    <div>
      <div className="sw-td-score-row-head">
        <span className="sw-td-score-row-name">{name}</span>
        <span className="sw-td-score-row-values">
          {before.toFixed(2)}
          <span className="sw-td-kpi-arrow"> → </span>
          <span className="sw-td-kpi-regression">{after.toFixed(2)}</span>
        </span>
      </div>
      <div className="sw-td-score-track" aria-hidden>
        <span className="sw-td-score-fill-before" style={{ width: `${before * 100}%` }} />
        <span className="sw-td-score-fill-after" style={{ width: `${(1 - before) * 100}%`, opacity: 0.35 }} />
      </div>
      <div className="sw-td-score-track mt-1" aria-hidden>
        <span className="sw-td-score-fill-after" style={{ width: `${after * 100}%` }} />
        <span style={{ flex: 1 }} />
      </div>
    </div>
  );
}

function TraceRowButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button type="button" className="sw-td-trace-btn" aria-label={label} onClick={onClick}>
      <TraceLinkIcon />
    </button>
  );
}

function KpiPassScore({ from, to }: { from: number; to: number }) {
  return (
    <div className="sw-td-kpi">
      <p className="sw-td-kpi-label">Pass score</p>
      <p className="sw-td-kpi-value tabular-nums">
        <span>{from.toFixed(2)}</span>
        <span className="sw-td-kpi-arrow"> → </span>
        <span className="sw-td-kpi-regression">{to.toFixed(2)}</span>
      </p>
    </div>
  );
}

function Kpi({
  label,
  value,
  regression = false,
}: {
  label: string;
  value: ReactNode;
  regression?: boolean;
}) {
  const valueClass = typeof value === "string" && regression ? "sw-td-kpi-regression" : "";
  return (
    <div className="sw-td-kpi">
      <p className="sw-td-kpi-label">{label}</p>
      {typeof value === "string" ? (
        <p className={`sw-td-kpi-value tabular-nums ${valueClass}`}>{value}</p>
      ) : (
        <div className="sw-td-kpi-value">{value}</div>
      )}
    </div>
  );
}

function TabButton({
  children,
  active,
  onClick,
}: {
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

type ToolBadgeTone = "ok" | "bad" | "skip";

function VersionColumn({
  version,
  runRef,
  outcome,
  score,
  passed,
  agentText,
  toolName,
  toolBadge,
  toolBadgeTone,
  toolResult,
}: {
  version: string;
  runRef: string;
  outcome: string;
  score: number;
  passed: boolean;
  agentText: string;
  toolName: string;
  toolBadge: string;
  toolBadgeTone: ToolBadgeTone;
  toolResult?: string;
}) {
  return (
    <div className="sw-td-version-col">
      <div className="sw-td-version-head">
        <span>
          {version} <span className="sw-td-version-meta">{runRef}</span>
        </span>
        <span className={`sw-td-outcome ${passed ? "sw-td-pass" : "sw-td-fail"}`}>
          <span className="sw-td-outcome-dot" />
          {outcome} {score.toFixed(2)}
        </span>
      </div>
      <div className="sw-td-block">
        <p className="sw-td-block-label">Customer</p>
        <p className="sw-td-block-body">{CUSTOMER_MSG}</p>
      </div>
      <div className={`sw-td-block ${passed ? "sw-td-block-ok" : "sw-td-block-bad"}`}>
        <p className="sw-td-block-label">Internal tool</p>
        <div className="sw-td-tool">
          <div className="sw-td-tool-head">
            <span className="sw-td-tool-name">{toolName}</span>
            <span className={`sw-td-tool-badge sw-td-tool-badge-${toolBadgeTone}`}>{toolBadge}</span>
          </div>
          {toolResult ? <p className="sw-td-tool-result">{toolResult}</p> : null}
        </div>
      </div>
      <div className={`sw-td-block ${passed ? "sw-td-block-ok" : "sw-td-block-bad"}`}>
        <p className="sw-td-block-label">Support agent</p>
        <div className="sw-td-agent-row">
          <span
            className={`sw-td-agent-avatar ${passed ? "sw-td-agent-avatar-ok" : "sw-td-agent-avatar-bad"}`}
            aria-hidden
          >
            AI
          </span>
          <div className={`sw-td-bubble ${passed ? "sw-td-bubble-ok" : "sw-td-bubble-bad"}`}>{agentText}</div>
        </div>
      </div>
    </div>
  );
}

function DiffLine({ n, kind, text }: { n: number; kind: "del" | "add" | "plain"; text: string }) {
  const kindClass =
    kind === "del" ? "sw-td-diff-del" : kind === "add" ? "sw-td-diff-add" : "sw-td-diff-plain";
  return (
    <div className={`sw-td-diff-line ${kindClass}`}>
      <span className="sw-td-diff-line-num">{n}</span>
      <span>{text}</span>
    </div>
  );
}

/** Same palette as `SystemStatusCard` status bars (+ fail coral). */
const SPARK_BAR_COLOR = {
  operational: "#22c55e",
  degraded: "#f97316",
  failed: "#e86868",
} as const;

type SparkDayState = keyof typeof SPARK_BAR_COLOR | "empty";

function SparkBars({ runId, from, to }: { runId: string; from: number; to: number }) {
  const history = scoreHistoryForRun(runId, from, to);
  return (
    <span className="sw-td-spark" aria-hidden>
      {history.map((state, i) => (
        <span key={i} className="sw-td-spark-cell">
          <span
            className={`sw-td-spark-pill ${state === "empty" ? "sw-td-spark-pill--empty" : ""}`}
            style={{
              height: state === "empty" ? "72%" : "88%",
              backgroundColor: state === "empty" ? undefined : SPARK_BAR_COLOR[state],
            }}
          />
        </span>
      ))}
    </span>
  );
}

/** Green pass segment → orange/red regression tail → hollow placeholders (SystemStatus-style). */
function scoreHistoryForRun(runId: string, from: number, to: number): SparkDayState[] {
  const total = 28;
  const drop = Math.max(0, Math.min(0.55, from - to));
  let seed = 0;
  for (let i = 0; i < runId.length; i++) seed += runId.charCodeAt(i);

  const emptyCount = 2;
  const failCount = Math.min(8, Math.max(3, Math.round(2 + drop * 14 + (seed % 2))));
  const degradeCount = Math.min(4, Math.max(1, Math.round(failCount * 0.35)));
  const passCount = Math.max(4, total - failCount - degradeCount - emptyCount);

  return [
    ...Array(passCount).fill("operational" as const),
    ...Array(degradeCount).fill("degraded" as const),
    ...Array(failCount).fill("failed" as const),
    ...Array(emptyCount).fill("empty" as const),
  ].slice(0, total);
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
    <button type="button" className="sw-td-icon-btn" aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-[var(--admin-danger)]" aria-hidden>
      <path
        fill="currentColor"
        d="M8 1.2 1.4 14h13.2L8 1.2ZM8 5.5a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-1.5 0v-3A.75.75 0 0 1 8 5.5Zm0 6.25a.85.85 0 1 0 0-1.7.85.85 0 0 0 0 1.7Z"
      />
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
      <path d="M4.25 4.25 11.75 11.75M11.75 4.25 4.25 11.75" strokeLinecap="round" />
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

function TraceLinkIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="4.25" cy="4.75" r="2" />
      <circle cx="11.75" cy="4.75" r="2" />
      <circle cx="8" cy="11.75" r="2" />
      <path d="M5.9 6.35 7.35 9.65M10.1 6.35 8.65 9.65" strokeLinecap="round" />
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