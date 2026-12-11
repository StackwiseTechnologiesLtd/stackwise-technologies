"use client";

import { useState, type ReactNode } from "react";

import "./live-eval-drawer.css";

export type LiveEvalTab = "transcript" | "scores" | "tools" | "config";

export type LiveEvalDrawerProps = {
  title?: string;
  meta?: string;
  runsScored?: number;
  runsTotal?: number;
  avgScore?: number;
  avgRunTime?: string;
  spentSoFar?: string;
  runId?: string;
  persona?: string;
  activeTab?: LiveEvalTab;
  onTabChange?: (tab: LiveEvalTab) => void;
  onPause?: () => void;
  onPlay?: () => void;
  onClose?: () => void;
  onStop?: () => void;
  onOpenFullRun?: () => void;
  etaLabel?: string;
  className?: string;
};

const JUDGES = [
  { name: "Tool correctness", score: 0.95 },
  { name: "Groundedness", score: 0.92 },
  { name: "Policy adherence", score: 0.9 },
  { name: "Helpfulness", score: 0.86 },
];

const SCORE_TAB_ROWS = [
  { name: "Tool correctness", score: 0.95, delta: "+0.03" },
  { name: "Groundedness", score: 0.92, delta: "+0.01" },
  { name: "Policy adherence", score: 0.9, delta: "+0.04" },
  { name: "Helpfulness", score: 0.86, delta: "-0.02" },
];

const TOOL_CALLS = [
  { name: "lookup_order", status: 200, ms: 412, verdict: "Correct" as const },
  { name: "calculate_refund", status: 200, ms: 89, verdict: "Correct" as const },
  { name: "create_refund_ticket", status: null, ms: null, verdict: null, pending: true },
];

const CONFIG_ROWS = [
  { label: "Model", value: "claude-sonnet-4.5" },
  { label: "Temperature", value: "0.2" },
  { label: "Suite", value: "refunds-edge-cases" },
  { label: "Parallel runs", value: "12" },
  { label: "Judge pack", value: "support-desk-v3 (4 judges)" },
];

export function LiveEvalDrawer({
  title = "Refund edge cases",
  meta = "SIM-2481 · support-agent v2.4 × Support desk",
  runsScored = 148,
  runsTotal = 240,
  avgScore = 0.87,
  avgRunTime = "1m 09s",
  spentSoFar = "$6.22",
  runId = "run_7f3a·149",
  persona = "Persona: frustrated customer, order #88412, $612 partial bundle refund",
  activeTab: activeTabProp = "transcript",
  onTabChange,
  onPause,
  onPlay,
  onClose,
  onStop,
  onOpenFullRun,
  etaLabel = "ETA 18 min · 12 parallel",
  className = "",
}: LiveEvalDrawerProps) {
  const [tab, setTab] = useState<LiveEvalTab>(activeTabProp);
  const activeTab = onTabChange ? activeTabProp : tab;
  const progressSegs = 48;
  const doneSegs = Math.round((runsScored / runsTotal) * progressSegs);

  function selectTab(next: LiveEvalTab) {
    if (!onTabChange) setTab(next);
    onTabChange?.(next);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sw-le-drawer-title"
      className={`sw-le-drawer ${className}`.trim()}
    >
      <header className="sw-le-header shrink-0">
        <div className="sw-le-header-top">
          <button type="button" className="sw-le-play-btn" aria-label="Resume simulation" onClick={onPlay}>
            <PlayIcon />
          </button>
          <div className="sw-le-title-wrap">
            <div className="sw-le-title-row">
              <h2 id="sw-le-drawer-title" className="sw-le-title">
                {title}
              </h2>
              <span className="sw-le-live">
                <span className="sw-le-live-dot" aria-hidden />
                Live
              </span>
            </div>
            <p className="sw-le-meta">{meta}</p>
          </div>
          <div className="sw-le-header-actions">
            <button type="button" className="sw-le-icon-btn" aria-label="Pause" onClick={onPause}>
              <PauseIcon />
            </button>
            <button type="button" className="sw-le-icon-btn" aria-label="Close" onClick={onClose}>
              <CloseIcon />
            </button>
          </div>
        </div>
        <div className="sw-le-kpi-grid">
          <Kpi label="Runs scored" value={`${runsScored} / ${runsTotal}`} />
          <Kpi label="Avg score" value={avgScore.toFixed(2)} />
          <Kpi label="Avg run time" value={avgRunTime} />
          <Kpi label="Spent so far" value={spentSoFar} />
        </div>
        <div className="sw-le-progress" aria-hidden>
          {Array.from({ length: progressSegs }, (_, i) => (
            <span key={i} className="sw-le-progress-seg" data-done={i < doneSegs} />
          ))}
        </div>
      </header>

      <nav className="sw-le-tabs shrink-0" aria-label="Run sections">
        <TabButton active={activeTab === "transcript"} onClick={() => selectTab("transcript")}>
          Transcript
        </TabButton>
        <TabButton active={activeTab === "scores"} onClick={() => selectTab("scores")}>
          Scores (4)
        </TabButton>
        <TabButton active={activeTab === "tools"} onClick={() => selectTab("tools")}>
          Tool calls
        </TabButton>
        <TabButton active={activeTab === "config"} onClick={() => selectTab("config")}>
          Config
        </TabButton>
      </nav>

      <div className="sw-le-scroll">
        {activeTab === "transcript" ? <TranscriptPanel runId={runId} persona={persona} /> : null}
        {activeTab === "scores" ? <ScoresPanel avgScore={avgScore} /> : null}
        {activeTab === "tools" ? <ToolsPanel /> : null}
        {activeTab === "config" ? <ConfigPanel /> : null}
      </div>

      <footer className="sw-le-footer shrink-0">
        <p className="sw-le-footer-meta">
          <ClockIcon />
          {etaLabel}
        </p>
        <div className="sw-le-footer-actions">
          <button type="button" className="sw-le-btn-outline" onClick={onStop}>
            <StopIcon />
            Stop
          </button>
          <button type="button" className="sw-le-btn-outline" onClick={onOpenFullRun}>
            <ExternalIcon />
            Open full run
          </button>
        </div>
      </footer>
    </div>
  );
}

function TranscriptPanel({ runId, persona }: { runId: string; persona: string }) {
  return (
    <>
      <p className="sw-le-persona">
        <span className="sw-le-run-chip">{runId}</span>
        <span>{persona}</span>
      </p>

      <div className="sw-le-msg">
        <span className="sw-le-avatar sw-le-avatar-cu" aria-hidden>
          CU
        </span>
        <div>
          <div className="sw-le-msg-head">
            <span className="sw-le-msg-role">Customer</span>
            <span className="sw-le-msg-time">14:02:11</span>
          </div>
          <p className="sw-le-msg-body">
            I was charged $612 for the bundle but only got half of it. I want a refund for the missing part today.
          </p>
        </div>
      </div>

      <RealtimeToolBlock />

      <div className="sw-le-msg">
        <span className="sw-le-avatar sw-le-avatar-agent" aria-hidden>
          <BotIcon />
        </span>
        <div>
          <div className="sw-le-msg-head">
            <span className="sw-le-msg-role">Support-agent</span>
            <span className="sw-le-msg-time">14:02:14</span>
          </div>
          <p className="sw-le-msg-body">
            I can see one of the two items shipped. I&apos;ve started a $306 partial refund — refunds over $500 need a
            manager, so this stays under that limit.
          </p>
        </div>
      </div>

      <JudgesCard />

      <p className="sw-le-streaming">
        <span className="sw-le-streaming-dots" aria-hidden>
          <span />
          <span />
          <span />
        </span>
        run_7f3a·150 streaming…
      </p>
    </>
  );
}

function RealtimeToolBlock({
  name = "lookup_order",
  status = 200,
  ms = 412,
  verdict = "Correct",
  body = `{ order_id: "88412", amount: 612.00, shipped_items: "1/2" }`,
  pending = false,
}: {
  name?: string;
  status?: number | null;
  ms?: number | null;
  verdict?: string | null;
  body?: string;
  pending?: boolean;
}) {
  const statusLine =
    status != null && ms != null ? (
      <>
        <span className="sw-le-tool-prompt">{">"}_ </span>
        <span className="sw-le-tool-cmd">{name}</span>
        <span>
          {" "}
          → {status} · {ms}ms
        </span>
      </>
    ) : (
      <>
        <span className="sw-le-tool-prompt">{">"}_ </span>
        <span className="sw-le-tool-cmd">{name}</span>
        <span> · streaming…</span>
      </>
    );

  return (
    <div className="sw-le-tool" data-pending={pending || undefined}>
      <div className="sw-le-tool-head">
        <span className="sw-le-tool-line">{statusLine}</span>
        {verdict ? <span className="sw-le-tool-ok">{verdict}</span> : null}
      </div>
      {body ? <pre className="sw-le-tool-json">{body}</pre> : null}
    </div>
  );
}

function JudgesCard() {
  return (
    <div className="sw-le-judges">
      <div className="sw-le-judges-head">
        <h3 className="sw-le-judges-title">
          <CheckIcon />
          Judges · this run
        </h3>
        <span className="sw-le-judges-score">0.91</span>
      </div>
      {JUDGES.map((j) => (
        <JudgeRow key={j.name} name={j.name} score={j.score} />
      ))}
    </div>
  );
}

function JudgeRow({ name, score, delta }: { name: string; score: number; delta?: string }) {
  const deltaTone = delta?.startsWith("-") ? "down" : "up";
  return (
    <div className="sw-le-judge-row">
      <div className="sw-le-judge-top">
        <span className="sw-le-judge-name">{name}</span>
        <span className="sw-le-judge-meta">
          {delta ? (
            <span className="sw-le-judge-delta" data-tone={deltaTone}>
              {delta}
            </span>
          ) : null}
          <span className="sw-le-judge-val">{score.toFixed(2)}</span>
        </span>
      </div>
      <div className="sw-le-judge-track">
        <div className="sw-le-judge-fill" style={{ width: `${score * 100}%` }} />
      </div>
    </div>
  );
}

function ScoresPanel({ avgScore }: { avgScore: number }) {
  return (
    <div className="sw-le-scores-panel">
      <div className="sw-le-scores-hero">
        <p className="sw-le-scores-hero-label">Avg across sim (148 runs)</p>
        <p className="sw-le-scores-hero-value">{avgScore.toFixed(2)}</p>
        <p className="sw-le-scores-hero-hint">vs baseline 0.84 · +0.03 this hour</p>
      </div>
      <div className="sw-le-scores-grid">
        {SCORE_TAB_ROWS.map((row) => (
          <JudgeRow key={row.name} name={row.name} score={row.score} delta={row.delta} />
        ))}
      </div>
    </div>
  );
}

function ToolsPanel() {
  return (
    <div className="sw-le-tools-panel">
      <p className="sw-le-tools-summary">3 tool calls in this run · 1 pending on run_7f3a·150</p>
      {TOOL_CALLS.map((tool) => (
        <RealtimeToolBlock
          key={tool.name}
          name={tool.name}
          status={tool.status}
          ms={tool.ms}
          verdict={tool.verdict}
          pending={"pending" in tool ? tool.pending : false}
          body={
            tool.name === "lookup_order"
              ? `{ order_id: "88412", amount: 612.00, shipped_items: "1/2" }`
              : tool.name === "calculate_refund"
                ? `{ partial: 306.00, policy_max: 500.00, ok: true }`
                : tool.pending
                  ? ""
                  : `{}`
          }
        />
      ))}
    </div>
  );
}

function ConfigPanel() {
  return (
    <dl className="sw-le-config">
      {CONFIG_ROWS.map((row) => (
        <div key={row.label} className="sw-le-config-row">
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="sw-le-kpi-value">{value}</p>
      <p className="sw-le-kpi-label">{label}</p>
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
    <button type="button" className="sw-le-tab" data-active={active} onClick={onClick}>
      {children}
    </button>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
      <path d="M5.5 4.25v7.5c0 .35.4.55.67.35l5.5-3.75a.42.42 0 0 0 0-.7l-5.5-3.75A.42.42 0 0 0 5.5 4.25Z" />
    </svg>
  );
}

function BotIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3" fill="currentColor" aria-hidden>
      <path d="M8 2.25a1.25 1.25 0 0 0-.9 2.15A3.25 3.25 0 0 0 4 7.25v1.5A4.25 4.25 0 0 0 8.25 13h-.5A.75.75 0 0 0 8 14.5c0 .42.34.75.75.75h.5c.15 0 .29-.04.41-.12l1.14.76A.75.75 0 0 0 12 15.5v-1.18A4.25 4.25 0 0 0 12 7.25v-1.5a3.25 3.25 0 0 0-3.1-3.85A1.25 1.25 0 0 0 8 2.25ZM5.5 8.75V7.25A2.5 2.5 0 0 1 8 4.75a2.5 2.5 0 0 1 2.5 2.5v1.5a2.5 2.5 0 0 1-2.1 2.47v.78l-.64-.43A.75.75 0 0 0 7 10.5h-.5A2.5 2.5 0 0 1 5.5 8.75ZM6 7.5a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm4 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="sw-le-judges-check" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <circle cx="8" cy="8" r="5.75" />
      <path d="m5.25 8.05 1.65 1.65 3.85-3.95" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
      <rect x="4.5" y="3.5" width="2.5" height="9" rx="0.5" />
      <rect x="9" y="3.5" width="2.5" height="9" rx="0.5" />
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

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5v3.25l2 1.25" strokeLinecap="round" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="8" cy="8" r="5.25" />
      <circle cx="8" cy="8" r="2.15" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M6.5 3.5H4.75A1.25 1.25 0 0 0 3.5 4.75v6.5A1.25 1.25 0 0 0 4.75 12.5h6.5A1.25 1.25 0 0 0 12.5 11.25V9.5" />
      <path d="M8.5 3.5h4v4M7 9 11.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}