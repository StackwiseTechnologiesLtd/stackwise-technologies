"use client";

import { AdminDataTable } from "@/components/admin/AdminDataTable";
import {
  agencyProjectStatusLabels,
  type AgencyProjectListItem,
} from "@/lib/agency/types";
import { formatShortRelativeTime } from "@/lib/format-relative-time";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import Link from "next/link";
import { useCallback, useState } from "react";

function formatNextDue(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export function AgencyProjectsList() {
  const [projects, setProjects] = useState<AgencyProjectListItem[]>([]);
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/projects${mineOnly ? "?mine=1" : ""}`,
      );
      if (!res.ok) throw new Error("Could not load projects");
      const json = (await res.json()) as { projects: AgencyProjectListItem[] };
      setProjects(json.projects);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [mineOnly]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  if (loading && projects.length === 0) {
    return <p className="text-sm text-muted">Loading projects…</p>;
  }

  if (error) {
    return <p className="text-sm text-[var(--admin-warn)]">{error}</p>;
  }

  if (projects.length === 0) {
    return (
      <p className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 text-sm text-muted">
        No delivery projects yet. Use <strong className="text-foreground">New project</strong>{" "}
        for referral or direct wins, or mark a CRM opportunity as{" "}
        <strong className="text-foreground">Won</strong> to create one from the pipeline.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 text-sm text-muted">
        <input
          type="checkbox"
          checked={mineOnly}
          onChange={(e) => setMineOnly(e.target.checked)}
        />
        Assigned to me
      </label>
      <AdminDataTable
        rows={projects}
        rowKey={(project) => project.id}
        searchPlaceholder="Search projects"
        onRefresh={load}
        defaultOrderBy="updated"
        defaultOrder="desc"
        layout="table"
        fixedLayout
        hideFooterWhenSinglePage
        minWidth="44rem"
        searchText={(project) =>
          `${project.title} ${project.clientName} ${project.assigneeEmail ?? ""} ${agencyProjectStatusLabels[project.status]}`
        }
        columns={[
          {
            id: "title",
            label: "Project",
            width: "32%",
            sortValue: (project) => project.title,
            render: (project) => (
              <Link
                href={`/admin/projects/${project.id}`}
                className="font-medium text-accent hover:underline"
              >
                {project.title}
              </Link>
            ),
          },
          {
            id: "client",
            label: "Client",
            width: "18%",
            sortValue: (project) => project.clientName,
            render: (project) => <span className="text-muted">{project.clientName}</span>,
          },
          {
            id: "status",
            label: "Status",
            width: "12%",
            sortValue: (project) => agencyProjectStatusLabels[project.status],
            render: (project) => (
              <span className="text-muted">{agencyProjectStatusLabels[project.status]}</span>
            ),
          },
          {
            id: "progress",
            label: "Milestones",
            width: "14%",
            align: "right",
            sortValue: (project) =>
              project.milestoneTotal > 0
                ? project.milestoneDone / project.milestoneTotal
                : 0,
            render: (project) => (
              <span className="tabular-nums text-muted">
                {project.milestoneDone}/{project.milestoneTotal}
              </span>
            ),
          },
          {
            id: "nextDue",
            label: "Next due",
            width: "12%",
            align: "right",
            sortValue: (project) => project.nextDueAt ?? "",
            render: (project) => (
              <span className="tabular-nums text-muted">{formatNextDue(project.nextDueAt)}</span>
            ),
          },
          {
            id: "updated",
            label: "Updated",
            width: "12%",
            align: "right",
            sortValue: (project) => project.updatedAt,
            render: (project) => (
              <span className="tabular-nums text-muted">
                {formatShortRelativeTime(project.updatedAt)}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}