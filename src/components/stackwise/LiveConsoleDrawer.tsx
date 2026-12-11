"use client";

import "./live-console-drawer.css";

export type LiveConsoleDrawerProps = {
  title?: string;
  statusLabel?: string;
  meta?: string;
  currentStep?: number;
  totalSteps?: number;
  elapsedLabel?: string;
  remainingLabel?: string;
  stepsSummary?: string;
  onClose?: () => void;
  onDownloadLog?: () => void;
  onPause?: () => void;
  onStop?: () => void;
  className?: string;
};

type StepState = "done" | "running" | "queued";

type ConsoleStep = {
  n: number | string;
  title: string;
  duration?: string;
  state: StepState;
  priority?: "High";
};

const DEFAULT_STEPS: ConsoleStep[] = [
  { n: "1–10", title: "Recon, crawl and auth setup", duration: "6m 40s", state: "done" },
  { n: 11, title: "Map partner auth flows", duration: "2m 12s", state: "done" },
  { n: 12, title: "Replay tokens across tenants", duration: "1m 05s", state: "done" },
  { n: 13, title: "Probe /v1/payouts list filters", state: "done", priority: "High" },
  { n: 14, title: "Testing IDOR on /v1/payouts/{id}", duration: "3m 18s", state: "running" },
  { n: 15, title: "Mass assignment on /v1/partners", state: "queued" },
  { n: "16–22", title: "Rate limits and business logic (7)", state: "queued" },
];

const LOG_LINES: { time: string; parts: { text: string; tone?: "warn" | "ok" | "path" }[] }[] = [
  {
    time: "14:22:41",
    parts: [
      { text: " GET " },
      { text: "/v1/payouts?partner_id=acme", tone: "path" },
      { text: " mutate partner_id → globex" },
    ],
  },
  {
    time: "14:22:49",
    parts: [{ text: " replay tenant globex · 200 · totals visible" }],
  },
  {
    time: "14:23:03",
    parts: [{ text: "! candidate: cross-tenant read", tone: "warn" }],
  },
  {
    time: "14:23:18",
    parts: [
      { text: " PATCH " },
      { text: "/v1/payouts/po_91aa", tone: "path" },
      { text: " status=approved" },
    ],
  },
  {
    time: "14:23:27",
    parts: [{ text: "✓ reproduced · drafting #137", tone: "ok" }],
  },
];

const FINDINGS = [
  {
    id: "#136",
    title: "Payout list leaks partner totals",
    severity: "high" as const,
    status: "verified" as const,
  },
  {
    id: "#137",
    title: "Cross-tenant payout read",
    severity: "medium" as const,
    status: "verifying" as const,
  },
];

export function LiveConsoleDrawer({
  title = "Live console · Partner API",
  statusLabel = "Running",
  meta = "Run R-212 · OWASP API Top 10, Business logic · staging",
  currentStep = 14,
  totalSteps = 22,
  elapsedLabel = "21m elapsed",
  remainingLabel = "≈ 12m left",
  stepsSummary = "13 done · 1 running · 8 queued",
  onClose,
  onDownloadLog,
  onPause,
  onStop,
  className = "",
}: LiveConsoleDrawerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sw-lc-drawer-title"
      className={`sw-lc-drawer ${className}`.trim()}
    >
      <header className="sw-lc-header shrink-0">
        <div className="sw-lc-mark" aria-hidden>
          <ConsoleMarkIcon />
        </div>
        <div className="sw-lc-title-wrap">
          <div className="sw-lc-title-row">
            <h2 id="sw-lc-drawer-title" className="sw-lc-title">
              {title}
            </h2>
            <span className="sw-lc-status">
              <span className="sw-lc-status-dot" aria-hidden />
              {statusLabel}
            </span>
          </div>
          <p className="sw-lc-meta">{meta}</p>
        </div>
        <button type="button" className="sw-lc-icon-btn" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>

      <div className="sw-lc-scroll">
        <div className="sw-lc-progress-head">
          <span>
            Step <strong>{currentStep}</strong> of {totalSteps}
          </span>
          <span className="sw-lc-progress-meta">
            {elapsedLabel} · {remainingLabel}
          </span>
        </div>
        <SegmentProgress current={currentStep} total={totalSteps} />

        <section className="sw-lc-section" aria-labelledby="sw-lc-steps-title">
          <div className="sw-lc-section-head">
            <h3 id="sw-lc-steps-title" className="sw-lc-section-title">
              Steps
            </h3>
            <span className="sw-lc-section-meta">{stepsSummary}</span>
          </div>
          <div className="sw-lc-steps">
            {DEFAULT_STEPS.map((step) => (
              <div key={String(step.n)} className="sw-lc-step" data-state={step.state}>
                <span className="sw-lc-step-icon" aria-hidden>
                  <StepIcon state={step.state} />
                </span>
                <span className="sw-lc-step-title">
                  <span>
                    {typeof step.n === "number" ? `Step ${step.n}` : `Steps ${step.n}`} · {step.title}
                  </span>
                  {step.priority ? <span className="sw-lc-priority">{step.priority}</span> : null}
                </span>
                {step.duration ? <span className="sw-lc-step-duration">{step.duration}</span> : <span />}
              </div>
            ))}
          </div>
        </section>

        <section className="sw-lc-section" aria-labelledby="sw-lc-log-title">
          <span id="sw-lc-log-title" className="sr-only">
            Agent log
          </span>
          <div className="sw-lc-log-wrap">
            <div className="sw-lc-log-head">
              <span>Agent log</span>
              <span className="sw-lc-stream">
                <span className="sw-lc-stream-dot" aria-hidden />
                Streaming
              </span>
            </div>
            <pre className="sw-lc-log">
              {LOG_LINES.map((line) => (
                <div key={line.time}>
                  <span className="sw-lc-log-time">{line.time} </span>
                  {line.parts.map((part, i) => (
                    <span
                      key={i}
                      className={
                        part.tone === "warn"
                          ? "sw-lc-log-warn"
                          : part.tone === "ok"
                            ? "sw-lc-log-ok"
                            : part.tone === "path"
                              ? "sw-lc-log-path"
                              : undefined
                      }
                    >
                      {part.text}
                    </span>
                  ))}
                </div>
              ))}
            </pre>
          </div>
        </section>

        <section className="sw-lc-section" aria-labelledby="sw-lc-findings-title">
          <div className="sw-lc-section-head">
            <h3 id="sw-lc-findings-title" className="sw-lc-section-title">
              Findings so far
            </h3>
            <span className="sw-lc-section-meta">{FINDINGS.length}</span>
          </div>
          <div className="sw-lc-findings">
            {FINDINGS.map((f) => (
              <div key={f.id} className="sw-lc-finding">
                <span className="sw-lc-finding-id">{f.id}</span>
                <span className="sw-lc-finding-title">{f.title}</span>
                <span className="sw-lc-finding-badges">
                  <span className={`sw-lc-badge sw-lc-badge-${f.severity}`}>{f.severity}</span>
                  <span className={`sw-lc-badge sw-lc-badge-${f.status}`}>{f.status}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="sw-lc-footer shrink-0">
        <button type="button" className="sw-lc-btn-outline" onClick={onDownloadLog}>
          <DownloadIcon />
          Download log
        </button>
        <div className="sw-lc-footer-actions">
          <button type="button" className="sw-lc-btn-outline" onClick={onPause}>
            <PauseIcon />
            Pause
          </button>
          <button type="button" className="sw-lc-btn-stop" onClick={onStop}>
            Stop run
          </button>
        </div>
      </footer>
    </div>
  );
}

function SegmentProgress({ current, total }: { current: number; total: number }) {
  return (
    <div className="sw-lc-progress-bars" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="sw-lc-progress-seg" data-done={i < current} />
      ))}
    </div>
  );
}

function StepIcon({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <svg viewBox="0 0 16 16" className="size-3.5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="1.75">
        <path d="M3.5 8.25 6.5 11.25 12.5 4.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === "running") {
    return (
      <svg viewBox="0 0 16 16" className="size-3.5 text-orange-500" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="8" cy="8" r="5.25" />
        <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="1.35">
      <circle cx="8" cy="8" r="5.25" />
    </svg>
  );
}

function ConsoleMarkIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <circle cx="10" cy="6" r="2.25" />
      <circle cx="5" cy="14" r="2" />
      <circle cx="15" cy="14" r="2" />
      <path d="M8.4 7.6 6.2 12.2M11.6 7.6l2.2 4.6" strokeLinecap="round" />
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

function DownloadIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden>
      <path d="M8 2.75v7.5M5 7.25 8 10.5l3-3.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 12.5h10" strokeLinecap="round" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
      <rect x="4.5" y="3.5" width="2.5" height="9" rx="0.5" />
      <rect x="9" y="3.5" width="2.5" height="9" rx="0.5" />
    </svg>
  );
}