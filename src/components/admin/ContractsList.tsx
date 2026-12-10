"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ContractStatusBadge } from "@/components/admin/ContractStatusBadge";
import {
  contractBucket,
  contractDocumentKindHeaderLabel,
  type ContractBucket,
  type ContractEngagement,
} from "@/lib/contracts/types";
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

export function ContractsList({ engagements }: { engagements: ContractEngagement[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const base = { all: engagements.length, active: 0, awaiting: 0, draft: 0, ended: 0 };
    for (const engagement of engagements) base[contractBucket(engagement.status)] += 1;
    return base;
  }, [engagements]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return engagements.filter((engagement) => {
      if (filter !== "all" && contractBucket(engagement.status) !== filter) return false;
      if (!q) return true;
      return (
        engagement.reference.toLowerCase().includes(q) ||
        engagement.title.toLowerCase().includes(q) ||
        engagement.customerName.toLowerCase().includes(q) ||
        engagement.customerEmail.toLowerCase().includes(q) ||
        (engagement.companyName ?? "").toLowerCase().includes(q)
      );
    });
  }, [engagements, filter, query]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search agreements"
          aria-label="Search agreements"
          className="h-8 w-full max-w-xs rounded-lg border border-[var(--admin-border)] bg-transparent px-3 text-sm outline-none placeholder:text-muted"
        />
        <Link href="/admin/contracts/new" className={ADMIN_BTN_PRIMARY}>
          New agreement
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="tablist" aria-label="Agreement status">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={filter === item.id}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm ${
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

      <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--admin-border)]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr className="border-b border-[var(--admin-border)]">
              <th className="px-3 py-2 font-medium">Agreement</th>
              <th className="px-3 py-2 font-medium">Customer</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((engagement) => (
              <tr key={engagement.id} className="border-b border-[var(--admin-border)] last:border-0 hover:bg-[var(--admin-surface-hover)]">
                <td className="px-3 py-3">
                  <Link href={`/admin/contracts/${engagement.id}`} className="font-medium hover:underline">
                    {engagement.title || "Untitled agreement"}
                  </Link>
                  <p className="mt-0.5 font-mono text-xs text-muted">{engagement.reference}</p>
                </td>
                <td className="px-3 py-3">
                  <p>{engagement.companyName || engagement.customerName}</p>
                  <p className="text-xs text-muted">{engagement.customerEmail}</p>
                </td>
                <td className="px-3 py-3">
                  <ContractStatusBadge status={engagement.status} />
                </td>
                <td className="px-3 py-3 text-muted">
                  {contractDocumentKindHeaderLabel(engagement.documentKind)}
                </td>
                <td className="px-3 py-3 text-muted">{formatDate(engagement.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted">
            {engagements.length === 0 ? "No agreements yet." : "No agreement matches that."}
          </p>
        ) : null}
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
