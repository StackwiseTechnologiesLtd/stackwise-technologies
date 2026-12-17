"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { ContractStatusBadge } from "@/components/admin/ContractStatusBadge";
import {
  contractBucket,
  contractDocumentKindHeaderLabel,
  type ContractBucket,
  type ContractEngagement,
} from "@/lib/contracts/types";
import {
  daysWaitingOnClient,
  formatDaysWaitingLabel,
} from "@/lib/contracts/client-wait";
import { formatDate } from "@/lib/format-datetime";
import { ADMIN_BTN_PRIMARY } from "@/lib/ui/admin";

type Filter = "all" | ContractBucket;

const FILTERS: Array<{ id: Filter; label: string; dot: string }> = [
  { id: "all", label: "All agreements", dot: "bg-zinc-300" },
  { id: "active", label: "Active", dot: "bg-emerald-400" },
  { id: "awaiting", label: "Awaiting signature", dot: "bg-sky-400" },
  { id: "draft", label: "Draft", dot: "bg-zinc-400" },
  { id: "ended", label: "Ended", dot: "bg-zinc-500" },
];

export function ContractsList({
  engagements,
  initialFilter = "all",
  staleMinDays,
}: {
  engagements: ContractEngagement[];
  initialFilter?: Filter;
  staleMinDays?: number;
}) {
  const [filter, setFilter] = useState<Filter>(initialFilter);

  const counts = useMemo(() => {
    const base = { all: engagements.length, active: 0, awaiting: 0, draft: 0, ended: 0 };
    for (const engagement of engagements) base[contractBucket(engagement.status)] += 1;
    return base;
  }, [engagements]);

  const filtered = useMemo(() => {
    return engagements.filter((engagement) => {
      if (filter !== "all" && contractBucket(engagement.status) !== filter) return false;
      if (staleMinDays != null) {
        const days = daysWaitingOnClient(engagement);
        if (days == null || days < staleMinDays) return false;
      }
      return true;
    });
  }, [engagements, filter, staleMinDays]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
        <Link
          href="/admin/contracts/new"
          className={`${ADMIN_BTN_PRIMARY} w-full justify-center sm:w-auto`}
        >
          New agreement
        </Link>
      </div>

      {staleMinDays != null ? (
        <div className="mt-4 rounded-lg border border-[var(--admin-warn)]/40 bg-[var(--admin-warn)]/10 px-4 py-3 text-sm">
          Agreements with the client <strong>{staleMinDays}+ days</strong> without acceptance.{" "}
          <Link href="/admin/contracts?bucket=awaiting" className="text-accent hover:underline">
            Clear stale filter
          </Link>
        </div>
      ) : null}

      <div
        className="mt-4 -mx-1 flex gap-1 overflow-x-auto pb-px scrollbar-none"
        role="tablist"
        aria-label="Agreement status"
      >
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`inline-flex shrink-0 touch-manipulation items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm sm:py-1 ${
              filter === item.id
                ? "bg-[var(--admin-nav-active)] text-foreground"
                : "text-muted hover:text-foreground"
            }`}
            onClick={() => setFilter(item.id)}
          >
            <span aria-hidden className={`size-1.5 rounded-full ${item.dot}`} />
            {item.label} {counts[item.id]}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Summary label="Live agreements" value={counts.active} detail="Accepted or in delivery" />
        <Summary label="Awaiting signature" value={counts.awaiting} detail="Sent, waiting on the client" />
        <Summary label="Drafts" value={counts.draft} detail="Not sent yet" />
        <Summary label="Ended" value={counts.ended} detail="Completed" />
      </div>

      <div className="mt-4">
        <AdminDataTable
          rows={filtered}
          rowKey={(engagement) => engagement.id}
          searchPlaceholder="Search agreements"
          defaultOrderBy="updated"
          defaultOrder="desc"
          minWidth="720px"
          empty={engagements.length === 0 ? "No agreements yet." : "No agreement matches that."}
          searchText={(engagement) =>
            [
              engagement.reference,
              engagement.title,
              engagement.customerName,
              engagement.customerEmail,
              engagement.companyName ?? "",
            ].join(" ")
          }
          columns={[
            {
              id: "title",
              label: "Agreement",
              sortValue: (engagement) => engagement.title || engagement.reference,
              render: (engagement) => (
                <>
                  <Link href={`/admin/contracts/${engagement.id}`} className="font-medium hover:underline">
                    {engagement.title || "Untitled agreement"}
                  </Link>
                  <p className="mt-0.5 font-mono text-xs text-muted">{engagement.reference}</p>
                </>
              ),
            },
            {
              id: "customer",
              label: "Customer",
              sortValue: (engagement) => engagement.companyName || engagement.customerName,
              render: (engagement) => (
                <>
                  <p>{engagement.companyName || engagement.customerName}</p>
                  <p className="text-xs text-muted">{engagement.customerEmail}</p>
                </>
              ),
            },
            {
              id: "status",
              label: "Status",
              sortValue: (engagement) => engagement.status,
              render: (engagement) => <ContractStatusBadge status={engagement.status} />,
            },
            {
              id: "waiting",
              label: "With client",
              sortValue: (engagement) => daysWaitingOnClient(engagement) ?? -1,
              className: "text-muted",
              render: (engagement) => {
                const days = daysWaitingOnClient(engagement);
                if (days == null) return <span>—</span>;
                return (
                  <span className={days >= 14 ? "text-[var(--admin-warn)]" : undefined}>
                    {formatDaysWaitingLabel(days)}
                  </span>
                );
              },
            },
            {
              id: "type",
              label: "Type",
              sortValue: (engagement) => engagement.documentKind,
              render: (engagement) => (
                <span className="text-muted">{contractDocumentKindHeaderLabel(engagement.documentKind)}</span>
              ),
            },
            {
              id: "updated",
              label: "Updated",
              sortValue: (engagement) => engagement.updatedAt,
              render: (engagement) => <span className="text-muted">{formatDate(engagement.updatedAt)}</span>,
            },
          ]}
        />
      </div>
    </div>
  );
}

function Summary({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 text-2xl text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </div>
  );
}
