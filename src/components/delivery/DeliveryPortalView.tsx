import {
  agencyProjectStatusLabels,
  type AgencyProjectDetail,
  type AgencyProjectMilestone,
} from "@/lib/agency/types";
import { SITE_NAME } from "@/lib/content";

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function nextOpenMilestone(milestones: AgencyProjectMilestone[]): AgencyProjectMilestone | null {
  return milestones.find((m) => !m.completedAt) ?? null;
}

export function DeliveryPortalView({
  detail,
  updatedLabel,
  embedded = false,
}: {
  detail: AgencyProjectDetail;
  updatedLabel: string;
  /** Tighter layout when previewed inside admin (not the client /delivery page). */
  embedded?: boolean;
}) {
  const { project, milestones } = detail;
  const done = milestones.filter((m) => m.completedAt).length;
  const total = milestones.length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const next = nextOpenMilestone(milestones);

  return (
    <div className={embedded ? "space-y-5" : "space-y-8"}>
      <header
        className={`space-y-3 border-b border-line ${embedded ? "pb-4" : "pb-5 sm:pb-6"}`}
      >
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{SITE_NAME}</p>
        <div>
          <h1 className="text-xl font-semibold leading-snug text-foreground sm:text-2xl">
            {project.title}
          </h1>
          <p className="mt-1 text-sm text-muted">{project.clientName}</p>
        </div>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">Delivery status</dt>
            <dd className="font-medium text-foreground">
              {agencyProjectStatusLabels[project.status]}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Last updated</dt>
            <dd className="text-foreground">{updatedLabel}</dd>
          </div>
        </dl>
        {total > 0 ? (
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs text-muted">
              <span>Overall progress</span>
              <span className="tabular-nums">
                {done}/{total} milestones ({pct}%)
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        ) : null}
        {next ? (
          <div className="rounded-lg border border-line bg-panel px-4 py-3 text-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Up next</p>
            <p className="mt-1 font-medium text-foreground">{next.title}</p>
            <p className="mt-0.5 text-xs text-muted">
              {next.dueAt ? `Target: ${formatWhen(next.dueAt)}` : "No target date yet"}
            </p>
          </div>
        ) : total > 0 && done === total ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            All milestones on this project are complete.
          </div>
        ) : null}
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Milestone timeline</h2>
        {milestones.length === 0 ? (
          <p className="text-sm text-muted">Your project lead will add milestones here as work is planned.</p>
        ) : (
          <ol className="relative space-y-0 border-l border-line pl-4">
            {milestones.map((m, index) => {
              const complete = Boolean(m.completedAt);
              const isNext = next?.id === m.id;
              return (
                <li
                  key={m.id}
                  className={`relative ${embedded ? "pb-4 last:pb-0" : "pb-6 last:pb-0"}`}
                >
                  <span
                    className={`absolute -left-[1.35rem] top-1 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
                      complete
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : isNext
                          ? "border-[#541111] bg-white text-[#541111]"
                          : "border-line bg-panel text-muted"
                    }`}
                    aria-hidden
                  >
                    {complete ? "✓" : index + 1}
                  </span>
                  <div
                    className={`rounded-lg border px-3 py-2.5 sm:px-4 ${
                      isNext && !complete
                        ? "border-[#541111]/30 bg-[#541111]/5"
                        : "border-line bg-panel"
                    }`}
                  >
                    <p
                      className={
                        complete ? "text-sm text-muted line-through" : "text-sm font-medium text-foreground"
                      }
                    >
                      {m.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {complete
                        ? `Completed ${formatWhen(m.completedAt)}`
                        : m.dueAt
                          ? `Due ${formatWhen(m.dueAt)}`
                          : "Scheduled — date TBC"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {embedded ? null : (
        <p className="text-center text-xs text-muted">
          Read-only view for {project.clientName}. Questions? Reply to your Stackwise contact.
        </p>
      )}
    </div>
  );
}