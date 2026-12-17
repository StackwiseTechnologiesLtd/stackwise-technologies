"use client";

import { AdminAreaSparkline } from "@/components/admin/AdminAreaSparkline";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { useToast } from "@/components/ToastProvider";
import { formatDate } from "@/lib/format-datetime";
import type { OperatorApproval } from "@/lib/ops/approvals";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

type Bucket = "waiting" | "outreach" | "agreements" | "followups" | "decided";

const BUCKETS: { id: Bucket; label: string }[] = [
  { id: "waiting", label: "Waiting" },
  { id: "outreach", label: "Outreach" },
  { id: "agreements", label: "Agreements" },
  { id: "followups", label: "Follow-ups" },
  { id: "decided", label: "Decided" },
];

function isFollowUp(row: OperatorApproval): boolean {
  return row.title.startsWith("Follow up");
}

function inBucket(row: OperatorApproval, bucket: Bucket): boolean {
  if (bucket === "decided") return row.status !== "pending";
  if (row.status !== "pending") return false;
  if (bucket === "waiting") return true;
  if (bucket === "followups") return isFollowUp(row);
  if (bucket === "agreements") return row.kind === "contract_send";
  return row.kind === "outreach_send" && !isFollowUp(row);
}

export function approvalKindLabel(row: OperatorApproval): string {
  if (isFollowUp(row)) return "Follow-up";
  if (row.kind === "contract_send") return "Agreement";
  if (row.kind === "outreach_send") return "Outreach";
  if (row.kind === "linkedin_reply") return "LinkedIn reply";
  return row.kind;
}

export function approvalStatusLabel(status: string): string {
  if (status === "pending") return "Waiting";
  if (status === "approved") return "Approved";
  if (status === "denied") return "Declined";
  if (status === "running") return "Sending";
  if (status === "failed") return "Failed";
  if (status === "expired") return "Expired";
  if (status === "superseded") return "Replaced";
  return status;
}

function statusTone(status: string): { dot: string; pill: string } {
  if (status === "pending") return { dot: "bg-amber-300", pill: "border-amber-400/50 text-amber-200" };
  if (status === "approved") return { dot: "bg-emerald-300", pill: "border-emerald-400/50 text-emerald-200" };
  if (status === "running") return { dot: "bg-sky-300", pill: "border-sky-400/50 text-sky-200" };
  if (status === "failed") return { dot: "bg-red-300", pill: "border-red-400/50 text-red-200" };
  if (status === "denied") return { dot: "bg-stone-400", pill: "border-stone-500/50 text-stone-300" };
  return { dot: "bg-stone-500", pill: "border-[var(--admin-border)] text-muted" };
}

function stamp(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

function monthKey(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
}

function recentMonths(count: number): { key: string; label: string }[] {
  const now = new Date();
  const months: { key: string; label: string }[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({
      key: `${date.getUTCFullYear()}-${date.getUTCMonth()}`,
      label: date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
    });
  }
  return months;
}

const MONTHS = recentMonths(6);

function series(rows: OperatorApproval[], at: (row: OperatorApproval) => string | null): number[] {
  const totals = new Map(MONTHS.map((month) => [month.key, 0]));
  for (const row of rows) {
    const iso = at(row);
    if (!iso) continue;
    const key = monthKey(stamp(iso));
    if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  return MONTHS.map((month) => totals.get(month.key) ?? 0);
}

function Metric({
  label,
  value,
  caption,
  values,
  color,
}: {
  label: string;
  value: number;
  caption: string;
  values: number[];
  color: string;
}) {
  return (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] text-muted">{label}</p>
        <p className="mt-1 text-2xl font-medium leading-none tabular-nums">{value}</p>
        <p className="mt-1.5 text-[11px] leading-snug text-muted">{caption}</p>
      </div>
      <AdminAreaSparkline
        values={values}
        labels={MONTHS.map((month) => month.label)}
        color={color}
        name="Requests"
        formatValue={(count) => String(Math.round(count))}
        className="h-10 w-full max-w-[6.5rem] shrink-0 sm:w-24"
      />
    </div>
  );
}

export function ApprovalsPanel() {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState<OperatorApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [bucket, setBucket] = useState<Bucket>("waiting");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/approvals");
      if (!res.ok) throw new Error("Could not load approvals");
      const json = (await res.json()) as { approvals: OperatorApproval[] };
      setRows(json.approvals ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const tally = { waiting: 0, outreach: 0, agreements: 0, followups: 0, decided: 0 };
    for (const row of rows) {
      for (const item of BUCKETS) {
        if (inBucket(row, item.id)) tally[item.id] += 1;
      }
    }
    return tally;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (!inBucket(row, bucket)) return false;
      if (!q) return true;
      return `${row.title} ${approvalKindLabel(row)} ${approvalStatusLabel(row.status)} ${row.summary} ${row.channels}`
        .toLowerCase()
        .includes(q);
    });
  }, [bucket, query, rows]);
  const waiting = rows.filter((row) => row.status === "pending");
  const outreach = waiting.filter((row) => row.kind === "outreach_send" && !isFollowUp(row));
  const agreements = waiting.filter((row) => row.kind === "contract_send");
  const decided = rows.filter((row) => row.status !== "pending");

  return (
    <div>
      <div className="flex flex-col gap-3">
        <div
          className="-mx-1 flex gap-0.5 overflow-x-auto pb-px scrollbar-none"
          role="tablist"
          aria-label="Approval buckets"
        >
          {BUCKETS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={bucket === item.id}
              className={`inline-flex shrink-0 touch-manipulation items-center gap-1.5 border-b-2 px-2.5 py-2 text-sm ${
                bucket === item.id
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
              onClick={() => setBucket(item.id)}
            >
              {item.label}
              <span className="text-xs text-muted">{counts[item.id]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search approvals"
            aria-label="Search approvals"
            className="h-10 w-full min-w-0 rounded-lg border border-[var(--admin-border)] bg-transparent px-3 text-sm outline-none placeholder:text-muted sm:max-w-xs"
          />
          <button
            type="button"
            className="inline-flex h-10 shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-[var(--admin-border)] px-3 text-xs font-medium hover:bg-[var(--admin-surface-hover)] sm:ml-auto"
            onClick={() => void load()}
          >
            Refresh
          </button>
        </div>
      </div>
      <div className="mt-3">
        <AdminDataTable
          rows={filtered}
          rowKey={(row) => row.id}
          searchable={false}
          hideRefresh
          dense
          defaultOrderBy="asked"
          defaultOrder="desc"
          empty={loading ? "Loading approvals…" : "Nothing in this view."}
          onRowClick={(row) => router.push(`/admin/approvals/${row.id}`)}
          header={
            <div className="grid divide-y divide-[var(--admin-border)] sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x xl:divide-y-0">
              <Metric
                label="Waiting"
                value={waiting.length}
                caption="Need a yes before anything goes out"
                values={series(waiting, (row) => row.createdAt)}
                color="#fbbf24"
              />
              <Metric
                label="Outreach"
                value={outreach.length}
                caption="Letter batches still unsent"
                values={series(outreach, (row) => row.createdAt)}
                color="#38bdf8"
              />
              <Metric
                label="Agreements"
                value={agreements.length}
                caption="Drafts waiting to be emailed"
                values={series(agreements, (row) => row.createdAt)}
                color="#c4b5fd"
              />
              <Metric
                label="Decided"
                value={decided.length}
                caption="Approved, declined, or closed"
                values={series(decided, (row) => row.decidedAt ?? row.createdAt)}
                color="#34d399"
              />
            </div>
          }
          columns={[
            {
              id: "n",
              label: "#",
              className: "w-10 text-muted",
              render: (row) => filtered.findIndex((item) => item.id === row.id) + 1,
            },
            {
              id: "request",
              label: "Request",
              sortValue: (row) => row.title,
              render: (row) => (
                <span className="inline-flex items-center gap-2">
                  <span className={`size-1.5 shrink-0 rounded-full ${statusTone(row.status).dot}`} />
                  <span className="font-medium">{row.title}</span>
                </span>
              ),
            },
            {
              id: "kind",
              label: "Kind",
              sortValue: (row) => approvalKindLabel(row),
              className: "text-muted",
              render: (row) => approvalKindLabel(row),
            },
            {
              id: "status",
              label: "Status",
              sortValue: (row) => row.status,
              render: (row) => (
                <span className={`inline-flex h-5 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium leading-none ${statusTone(row.status).pill}`}>
                  <span className={`size-1.5 rounded-full ${statusTone(row.status).dot}`} />
                  {approvalStatusLabel(row.status)}
                </span>
              ),
            },
            {
              id: "asked",
              label: "Asked",
              sortValue: (row) => stamp(row.createdAt),
              className: "text-muted",
              render: (row) => (stamp(row.createdAt) ? formatDate(stamp(row.createdAt)) : "—"),
            },
            {
              id: "via",
              label: "Via",
              sortValue: (row) => row.channels,
              className: "text-muted",
              render: (row) => row.channels || "—",
            },
          ]}
        />
      </div>
    </div>
  );
}
