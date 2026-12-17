"use client";

import {
  agencyProjectStatuses,
  agencyProjectStatusLabels,
  type AgencyProjectDetail,
  type AgencyProjectMilestone,
} from "@/lib/agency/types";
import {
  StackwiseDatePicker,
  StackwiseSelect,
  StackwiseTimePicker,
} from "@/components/stackwise";
import { buildLocalIsoFromDateAndTime } from "@/lib/calendar/datetime";
import { ADMIN_INPUT } from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import Link from "next/link";
import { useCallback, useState } from "react";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { AgencyProjectPortalInvites } from "@/components/admin/agency/AgencyProjectPortalInvites";
import { DeliveryPortalView } from "@/components/delivery/DeliveryPortalView";
import { isAdminDevPreviewsEnabled } from "@/lib/admin/dev-previews";

function formatDue(iso: string | null): string {
  if (!iso) return "No due date";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function AgencyProjectDetailPanel({ projectId }: { projectId: string }) {
  const [detail, setDetail] = useState<AgencyProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}`);
      if (!res.ok) throw new Error("Not found");
      setDetail((await res.json()) as AgencyProjectDetail);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function patchProject(body: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Update failed");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function addMilestone() {
    const trimmed = title.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmed,
          dueAt: buildLocalIsoFromDateAndTime(dueDate, dueTime),
        }),
      });
      if (!res.ok) throw new Error("Could not add milestone");
      setTitle("");
      setDueDate("");
      setDueTime("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function toggleMilestone(m: AgencyProjectMilestone) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/projects/milestones/${m.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !m.completedAt }),
      });
      if (!res.ok) throw new Error("Update failed");
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (loading && !detail) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  if (!detail) {
    return <p className="text-sm text-muted">Project not found.</p>;
  }

  const { project, milestones } = detail;
  const updatedLabel = new Date(project.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/projects" className="text-xs text-accent hover:underline">
          ← Projects
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{project.title}</h1>
        <p className="text-sm text-muted">{project.clientName}</p>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase text-muted">Status</p>
          <StackwiseSelect
            aria-label="Project status"
            className="mt-1"
            value={project.status}
            disabled={busy}
            onChange={(status) => void patchProject({ status })}
            options={agencyProjectStatuses.map((s) => ({
              value: s,
              label: agencyProjectStatusLabels[s],
            }))}
          />
        </div>
        {project.crmOpportunityId ? (
          <Link
            href={`/admin/crm/opportunities/${project.crmOpportunityId}`}
            className="text-sm text-accent hover:underline"
          >
            CRM opportunity
          </Link>
        ) : null}
        {project.contractEngagementId ? (
          <Link
            href={`/admin/contracts/${project.contractEngagementId}`}
            className="text-sm text-accent hover:underline"
          >
            Agreement
          </Link>
        ) : null}
        {project.paymentLinkId ? (
          <Link
            href={`/admin/payment-links/${project.paymentLinkId}`}
            className="text-sm text-accent hover:underline"
          >
            Payment link
          </Link>
        ) : null}
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Milestones</h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label className="text-[10px] font-semibold uppercase text-muted">
              Title
            </label>
            <input
              className={`${ADMIN_INPUT} mt-1`}
              value={title}
              disabled={busy}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid min-w-0 gap-2 sm:grid-cols-2 sm:w-72">
            <div>
              <label className="text-[10px] font-semibold uppercase text-muted">
                Due date
              </label>
              <div className="mt-1">
                <StackwiseDatePicker
                  value={dueDate}
                  onChange={setDueDate}
                  placeholder="Optional"
                  className={busy ? "pointer-events-none opacity-50" : ""}
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase text-muted">
                Due time
              </label>
              <div className="mt-1">
                <StackwiseTimePicker
                  value={dueTime}
                  onChange={setDueTime}
                  placeholder="Optional"
                  className={busy ? "pointer-events-none opacity-50" : ""}
                />
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={busy || !title.trim()}
            onClick={() => void addMilestone()}
            className="rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm font-medium hover:bg-[var(--admin-surface-hover)] disabled:opacity-50"
          >
            Add milestone
          </button>
        </div>

        {milestones.length === 0 ? (
          <p className="text-sm text-muted">No milestones yet.</p>
        ) : (
          <AdminDataTable
            rows={milestones}
            rowKey={(m) => m.id}
            layout="table"
            fixedLayout
            hideRefresh
            searchable={false}
            hideFooterWhenSinglePage
            minWidth="36rem"
            columns={[
              {
                id: "done",
                label: "Done",
                width: "3.5rem",
                render: (m) => (
                  <input
                    type="checkbox"
                    checked={Boolean(m.completedAt)}
                    disabled={busy}
                    onChange={() => void toggleMilestone(m)}
                    aria-label={`Complete ${m.title}`}
                  />
                ),
              },
              {
                id: "title",
                label: "Milestone",
                sortValue: (m) => m.sortOrder,
                render: (m) => (
                  <span
                    className={
                      m.completedAt ? "line-through text-muted" : "font-medium text-foreground"
                    }
                  >
                    {m.title}
                  </span>
                ),
              },
              {
                id: "due",
                label: "Due",
                width: "11rem",
                sortValue: (m) => m.dueAt ?? "",
                render: (m) => (
                  <span className="text-muted tabular-nums">{formatDue(m.dueAt)}</span>
                ),
              },
              {
                id: "completed",
                label: "Completed",
                width: "11rem",
                align: "right",
                sortValue: (m) => m.completedAt ?? "",
                render: (m) => (
                  <span className="text-muted tabular-nums">
                    {m.completedAt ? formatDue(m.completedAt) : "—"}
                  </span>
                ),
              },
            ]}
          />
        )}
      </section>

      <details className="group rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
          Client portal preview
          <span className="ml-2 text-xs font-normal text-muted">(read-only — same after invite + OTP)</span>
        </summary>
        <div className="border-t border-[var(--admin-border)] px-4 pb-4 pt-3">
          <div className="mx-auto max-w-lg overflow-hidden rounded-xl border border-[var(--admin-border)] bg-background p-4 sm:p-6">
            <DeliveryPortalView detail={detail} updatedLabel={updatedLabel} embedded />
          </div>
          {isAdminDevPreviewsEnabled() ? (
            <p className="mt-3 text-xs text-muted">
              Local fixtures:{" "}
              <Link href="/admin/projects/samples" className="text-accent hover:underline">
                Sample delivery projects
              </Link>
            </p>
          ) : null}
        </div>
      </details>

      <AgencyProjectPortalInvites projectId={project.id} />
    </div>
  );
}