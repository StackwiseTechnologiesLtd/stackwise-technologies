import {
  agencyProjectStatusLabels,
  type AgencyProjectDetail,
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

export function DeliveryPortalView({
  detail,
  updatedLabel,
}: {
  detail: AgencyProjectDetail;
  updatedLabel: string;
}) {
  const { project, milestones } = detail;
  const done = milestones.filter((m) => m.completedAt).length;

  return (
    <div className="space-y-8">
      <header className="space-y-1 border-b border-line pb-6">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{SITE_NAME}</p>
        <h1 className="text-2xl font-semibold text-foreground">{project.title}</h1>
        <p className="text-sm text-muted">{project.clientName}</p>
        <div className="flex flex-wrap gap-4 pt-2 text-sm">
          <span>
            Status:{" "}
            <strong className="font-medium text-foreground">
              {agencyProjectStatusLabels[project.status]}
            </strong>
          </span>
          <span className="text-muted">
            {done}/{milestones.length} milestones complete
          </span>
          <span className="text-muted">Updated {updatedLabel}</span>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Milestones</h2>
        {milestones.length === 0 ? (
          <p className="text-sm text-muted">No milestones listed yet.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
            {milestones.map((m) => (
              <li key={m.id} className="flex items-start gap-3 px-4 py-3 text-sm">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                    m.completedAt
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-line text-muted"
                  }`}
                  aria-hidden
                >
                  {m.completedAt ? "✓" : ""}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      m.completedAt ? "text-muted line-through" : "font-medium text-foreground"
                    }
                  >
                    {m.title}
                  </p>
                  <p className="text-xs text-muted">
                    {m.completedAt
                      ? `Completed ${formatWhen(m.completedAt)}`
                      : m.dueAt
                        ? `Due ${formatWhen(m.dueAt)}`
                        : "No due date"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-center text-xs text-muted">
        Read-only view for {project.clientName}. Questions? Reply to your Stackwise contact.
      </p>
    </div>
  );
}