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

const STATE_COLOR: Record<ExecutionRunState, string> = {
  completed: "#22c55e",
  running: "#86efac",
  queued: "#d4d4d8",
  failed: "#ef4444",
};

const STATE_DOT: Record<ExecutionRunState, string> = {
  completed: "bg-emerald-500",
  running: "bg-emerald-300",
  queued: "bg-zinc-300 dark:bg-zinc-600",
  failed: "bg-red-500",
};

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

      <p className="mt-1 text-sm leading-snug">
        <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          {successRatePercent.toFixed(1)}%
        </span>
        <span className="text-muted"> completed without error</span>
      </p>

      <div
        className="mt-4 flex h-2.5 w-full overflow-hidden rounded-md"
        role="img"
        aria-label="Execution mix"
      >
        {segments.map(({ state, value }) =>
          value > 0 ? (
            <span
              key={state}
              className="h-full min-w-[2px] first:rounded-l-md last:rounded-r-md"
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

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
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

      <div
        className="mt-2 grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1"
        role="img"
        aria-label={`${historyLabel}: recent run outcomes`}
      >
        {recentRuns.map((state, i) => (
          <span
            key={i}
            className="aspect-square min-w-0 rounded-[3px]"
            style={{ backgroundColor: STATE_COLOR[state] }}
            title={STATE_LABEL[state]}
          />
        ))}
      </div>
    </article>
  );
}

function LegendItem({ state, value }: { state: ExecutionRunState; value: number }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="flex min-w-0 items-center gap-2 text-muted">
        <span className={`size-2 shrink-0 rounded-full ${STATE_DOT[state]}`} aria-hidden />
        <span>{STATE_LABEL[state]}</span>
      </dt>
      <dd className="shrink-0 font-medium tabular-nums text-foreground">{value}</dd>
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