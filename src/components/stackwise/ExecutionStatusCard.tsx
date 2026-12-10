"use client";

export type ExecutionRunState = "completed" | "running" | "queued" | "failed";

export type ExecutionStatusCounts = {
  completed: number;
  running: number;
  queued: number;
  failed: number;
};

export type ExecutionStatusCardProps = {
  title?: string;
  periodLabel?: string;
  totalExecutions: number;
  /** 0–100 */
  successRatePercent: number;
  counts: ExecutionStatusCounts;
  /** Newest last — typically 48 items for the mini grid */
  recentRuns: ExecutionRunState[];
  recentLabel?: string;
  className?: string;
};

const STATE_LABEL: Record<ExecutionRunState, string> = {
  completed: "Completed",
  running: "Running",
  queued: "Queued",
  failed: "Failed",
};

/** Reference palette — completed (rich green), running (mint), queued (neutral), failed (coral). */
export const EXECUTION_STATUS_COLORS: Record<ExecutionRunState, string> = {
  completed: "#3cbf7a",
  running: "#b8e5c8",
  queued: "#e3e3e8",
  failed: "#e86868",
};

const STATE_COLOR = EXECUTION_STATUS_COLORS;

export function ExecutionStatusCard({
  title = "Execution status",
  periodLabel = "Last 24h",
  totalExecutions,
  successRatePercent,
  counts,
  recentRuns,
  recentLabel,
  className = "",
}: ExecutionStatusCardProps) {
  const segments: { state: ExecutionRunState; value: number }[] = [
    { state: "completed", value: counts.completed },
    { state: "running", value: counts.running },
    { state: "queued", value: counts.queued },
    { state: "failed", value: counts.failed },
  ];
  const historyLabel =
    recentLabel ?? `Last ${recentRuns.length} executions`;

  return (
    <article
      className={`flex flex-col rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),var(--admin-panel-inset)] sm:p-6 ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ExecutionCheckIcon />
          <h2 className="text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">{title}</h2>
        </div>
        <span className="shrink-0 text-xs text-muted">{periodLabel}</span>
      </header>

      <p className="mt-4 text-foreground">
        <span className="text-3xl font-semibold tabular-nums tracking-tight">{totalExecutions.toLocaleString()}</span>
        <span className="ml-1.5 text-sm font-medium text-muted">executions</span>
      </p>

      <p className="mt-1.5 text-sm leading-snug">
        <span className="font-semibold tabular-nums" style={{ color: STATE_COLOR.completed }}>
          {successRatePercent.toFixed(1)}%
        </span>
        <span className="text-muted"> completed without error</span>
      </p>

      <ExecutionMixBar segments={segments} className="mt-5" />

      <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-2.5 text-[13px]">
        <LegendItem state="completed" value={counts.completed} />
        <LegendItem state="running" value={counts.running} />
        <LegendItem state="queued" value={counts.queued} />
        <LegendItem state="failed" value={counts.failed} />
      </dl>

      <div
        className="my-5 border-t border-dotted border-[var(--admin-border)]"
        aria-hidden
      />

      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>{historyLabel}</span>
        <span className="shrink-0">newest →</span>
      </div>

      <ExecutionHistoryGrid runs={recentRuns} ariaLabel={`${historyLabel}: recent run outcomes`} />
    </article>
  );
}

function ExecutionMixBar({
  segments,
  className = "",
}: {
  segments: { state: ExecutionRunState; value: number }[];
  className?: string;
}) {
  return (
    <div
      className={`flex h-[7px] w-full items-stretch gap-[3px] ${className}`.trim()}
      role="img"
      aria-label="Execution mix"
    >
      {segments.map(({ state, value }) =>
        value > 0 ? (
          <span
            key={state}
            className="h-full min-w-[3px] rounded-full"
            style={{
              flexGrow: value,
              flexBasis: 0,
              backgroundColor: STATE_COLOR[state],
            }}
            title={`${STATE_LABEL[state]}: ${value}`}
          />
        ) : null,
      )}
    </div>
  );
}

function ExecutionHistoryGrid({
  runs,
  ariaLabel,
  className = "",
}: {
  runs: ExecutionRunState[];
  ariaLabel: string;
  className?: string;
}) {
  const rowSize = Math.ceil(runs.length / 2);
  const top = runs.slice(0, rowSize);
  const bottom = runs.slice(rowSize);

  return (
    <div className={`mt-2.5 flex flex-col gap-1.5 ${className}`.trim()} role="img" aria-label={ariaLabel}>
      {[top, bottom].map((row, rowIdx) => (
        <div key={rowIdx} className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-[3px]">
          {row.map((state, i) => (
            <span
              key={`${rowIdx}-${i}`}
              className="h-3.5 min-w-0 rounded-[4px]"
              style={{ backgroundColor: STATE_COLOR[state] }}
              title={STATE_LABEL[state]}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function LegendItem({ state, value }: { state: ExecutionRunState; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex min-w-0 items-center gap-2 text-muted">
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: STATE_COLOR[state] }}
          aria-hidden
        />
        <span>{STATE_LABEL[state]}</span>
      </dt>
      <dd className="shrink-0 font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

function ExecutionCheckIcon() {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-hover)] text-muted">
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M5.25 8.25L7.25 10.25L10.85 5.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}