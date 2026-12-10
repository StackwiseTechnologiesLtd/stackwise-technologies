"use client";

import type {
  JobApplication,
  JobApplicationStats,
} from "@/lib/jobs/applications";
import { jobApplicationResponseStatuses } from "@/lib/jobs/applications";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import Link from "next/link";
import { StackwiseSelect } from "@/components/stackwise";
import { useCallback, useState } from "react";

function channelLabel(channel: JobApplication["channel"]): string {
  if (channel === "x_reply") return "X reply";
  if (channel === "ats") return "ATS";
  return "Manual";
}

const RESPONSE_STATUS_OPTIONS = jobApplicationResponseStatuses.map((s) => ({
  value: s,
  label: s,
}));

function statusClass(status: JobApplication["status"]): string {
  if (status === "submitted") return "text-[var(--admin-success)]";
  if (status === "partial") return "text-[var(--admin-warn)]";
  if (status === "failed") return "text-[var(--admin-danger)]";
  return "text-muted";
}

function formatWhen(iso: string): string {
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

export function JobApplicationsPanel({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [stats, setStats] = useState<JobApplicationStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/job-applications?limit=${compact ? 8 : 50}`,
      );
      if (!res.ok) throw new Error("Could not load applications");
      const data = (await res.json()) as {
        applications: JobApplication[];
        stats: JobApplicationStats;
      };
      setApplications(data.applications);
      setStats(data.stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Load failed");
    }
  }, [compact]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function updateResponse(id: string, responseStatus: string) {
    const res = await fetch("/api/admin/job-applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, responseStatus }),
    });
    if (res.ok) void load();
  }

  return (
    <div className="space-y-4">
      {stats && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Applied (7d)",
              value: stats.submittedLast7Days,
            },
            {
              label: "Applied (30d)",
              value: stats.submittedLast30Days,
            },
            {
              label: "X replies",
              value: stats.xReplyCount,
            },
            {
              label: "Awaiting response",
              value: stats.pendingResponse,
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-canvas)] px-3 py-2.5"
            >
              <p className="text-[11px] text-muted">{kpi.label}</p>
              <p className="text-xl font-semibold tabular-nums text-foreground">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p className="text-sm text-[var(--admin-danger)]">
          {error}{" "}
          <button type="button" className="underline" onClick={() => void load()}>
            Retry
          </button>
        </p>
      )}

      <AdminDataTable
        rows={applications}
        rowKey={(row) => row.id}
        searchPlaceholder="Search applications"
        onRefresh={load}
        defaultOrderBy="when"
        defaultOrder="desc"
        pageSize={compact ? 8 : 10}
        minWidth="36rem"
        empty={
          <>
            No applications recorded yet. Run <code className="text-xs">npm run growth:x-hiring:apply</code>.
          </>
        }
        searchText={(row) =>
          `${row.employerLabel ?? ""} ${row.roleTitle ?? ""} ${channelLabel(row.channel)} ${row.status} ${row.responseStatus}`
        }
        columns={[
          {
            id: "when",
            label: "When",
            sortValue: (row) => row.appliedAt,
            className: "whitespace-nowrap text-xs text-muted",
            render: (row) => formatWhen(row.appliedAt),
          },
          {
            id: "employer",
            label: "Employer / role",
            sortValue: (row) => row.employerLabel ?? "",
            render: (row) => (
              <>
                <p className="line-clamp-1 font-medium text-foreground">{row.employerLabel ?? "—"}</p>
                {row.roleTitle ? <p className="line-clamp-1 text-xs text-muted">{row.roleTitle}</p> : null}
              </>
            ),
          },
          {
            id: "channel",
            label: "Channel",
            sortValue: (row) => row.channel,
            className: "text-xs",
            render: (row) => (
              <>
                <span>{channelLabel(row.channel)}</span>
                <span className={`block ${statusClass(row.status)}`}>{row.status}</span>
              </>
            ),
          },
          {
            id: "links",
            label: "Links",
            className: "text-xs",
            render: (row) => (
              <>
                {row.sourcePostUrl ? (
                  <a href={row.sourcePostUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    Post
                  </a>
                ) : (
                  <span className="text-muted">—</span>
                )}
                {row.applyUrl ? (
                  <>
                    {" · "}
                    <a href={row.applyUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                      Apply
                    </a>
                  </>
                ) : null}
                {row.opportunityId ? (
                  <>
                    {" · "}
                    <Link href={`/admin/crm?o=${row.opportunityId}`} className="text-accent hover:underline">
                      CRM
                    </Link>
                  </>
                ) : null}
              </>
            ),
          },
          {
            id: "outcome",
            label: "Outcome",
            sortValue: (row) => row.responseStatus,
            render: (row) =>
              compact ? (
                <span className="text-xs text-muted">{row.responseStatus}</span>
              ) : (
                <StackwiseSelect
                  aria-label="Application response status"
                  className="min-w-[7.5rem]"
                  value={row.responseStatus}
                  onChange={(value) => void updateResponse(row.id, value)}
                  options={RESPONSE_STATUS_OPTIONS}
                />
              ),
          },
        ]}
      />
    </div>
  );
}