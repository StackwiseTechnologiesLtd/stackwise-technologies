"use client";

import { AdminActionButton } from "@/components/admin/AdminActionButton";
import { AdminDataTable, type AdminTableColumn } from "@/components/admin/AdminDataTable";
import type { InstagramAccount, InstagramCampaignInsight } from "@/lib/instagram/types";
import Link from "next/link";

function ctrPercent(clicks: number, sent: number): string {
  if (sent <= 0) return "—";
  return `${((clicks / sent) * 100).toFixed(1)}%`;
}

function formatRelative(iso: string | null): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const diffSec = Math.round((Date.now() - then) / 1000);
  if (diffSec < 3600) return `${Math.max(1, Math.floor(diffSec / 60))}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function accountLabel(accounts: InstagramAccount[], accountId: string): string {
  const a = accounts.find((x) => x.id === accountId);
  if (a?.username) return `@${a.username}`;
  return a?.igUserId?.slice(0, 10) ?? "—";
}

function triggerChip(trigger: InstagramCampaignInsight["triggerType"]): string {
  if (trigger === "dm") return "bg-sky-500/15 text-sky-300";
  if (trigger === "story_reply") return "bg-violet-500/15 text-violet-300";
  return "bg-fuchsia-500/15 text-fuchsia-300";
}

export function InstagramCampaignInsightsTable({
  insights,
  accounts,
  compact,
  emptyMessage = "No automations yet.",
  searchable = !compact,
  onRefresh,
  onToggleActive,
  onDelete,
}: {
  insights: InstagramCampaignInsight[];
  accounts: InstagramAccount[];
  compact?: boolean;
  emptyMessage?: string;
  searchable?: boolean;
  onRefresh?: () => void | Promise<void>;
  onToggleActive?: (id: string, active: boolean) => void;
  onDelete?: (id: string, name: string) => void;
}) {
  const columns: AdminTableColumn<InstagramCampaignInsight>[] = [
    {
      id: "name",
      label: "Campaign",
      sortValue: (row) => row.name,
      render: (row) => (
        <>
          <Link
            href={`/admin/instagram/activity?campaignId=${encodeURIComponent(row.campaignId)}`}
            className="font-medium text-foreground hover:text-accent"
          >
            {row.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted">
            <span className={`mr-1.5 inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-medium ${triggerChip(row.triggerType)}`}>
              {row.triggerType}
            </span>
            <code className="text-foreground/85">{row.keyword}</code>
          </p>
        </>
      ),
    },
  ];
  if (!compact) {
    columns.push({
      id: "account",
      label: "Account",
      sortValue: (row) => accountLabel(accounts, row.accountId),
      className: "text-xs text-muted",
      render: (row) => accountLabel(accounts, row.accountId),
    });
  }
  columns.push(
    {
      id: "sent7",
      label: "7d sent",
      align: "right",
      sortValue: (row) => row.sentLast7Days,
      className: "tabular-nums text-emerald-300/90",
      render: (row) => row.sentLast7Days,
    },
    {
      id: "sent",
      label: "Total sent",
      align: "right",
      sortValue: (row) => row.sentTotal,
      className: "tabular-nums",
      render: (row) => row.sentTotal,
    },
    {
      id: "people",
      label: "People",
      align: "right",
      sortValue: (row) => row.uniqueRecipients,
      className: "tabular-nums",
      render: (row) => row.uniqueRecipients,
    },
    {
      id: "clicks",
      label: "Clicks",
      align: "right",
      sortValue: (row) => row.linkClicks,
      className: "tabular-nums",
      render: (row) => row.linkClicks,
    },
    {
      id: "ctr",
      label: "CTR",
      align: "right",
      sortValue: (row) => (row.sentTotal > 0 ? row.linkClicks / row.sentTotal : 0),
      className: "tabular-nums text-muted",
      render: (row) => ctrPercent(row.linkClicks, row.sentTotal),
    },
  );
  if (!compact) {
    columns.push({
      id: "triggers",
      label: "7d triggers",
      align: "right",
      sortValue: (row) => row.triggersLast7Days,
      className: "tabular-nums",
      render: (row) => row.triggersLast7Days,
    });
  }
  columns.push({
    id: "last",
    label: "Last",
    sortValue: (row) => row.lastActivityAt ?? "",
    className: "text-xs text-muted",
    render: (row) => (
      <>
        {formatRelative(row.lastActivityAt)}
        {row.failedTotal > 0 ? <span className="mt-0.5 block text-red-400/80">{row.failedTotal} failed</span> : null}
      </>
    ),
  });
  columns.push({
    id: "status",
    label: "Status",
    sortValue: (row) => (row.active ? "Live" : "Paused"),
    render: (row) => (
      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${row.active ? "text-emerald-300" : "text-muted"}`}>
        <span className={`size-1.5 rounded-full ${row.active ? "bg-emerald-400" : "bg-white/30"}`} />
        {row.active ? "Live" : "Paused"}
      </span>
    ),
  });
  if (!compact && (onToggleActive || onDelete)) {
    columns.push({
      id: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <span className="inline-flex flex-wrap justify-end gap-2">
          {onToggleActive ? (
            <AdminActionButton onClick={() => onToggleActive(row.campaignId, !row.active)}>
              {row.active ? "Pause" : "Resume"}
            </AdminActionButton>
          ) : null}
          {onDelete ? (
            <AdminActionButton className="text-red-400 hover:text-red-300" onClick={() => onDelete(row.campaignId, row.name)}>
              Delete
            </AdminActionButton>
          ) : null}
        </span>
      ),
    });
  }

  return (
    <AdminDataTable
      rows={insights}
      columns={columns}
      rowKey={(row) => row.campaignId}
      searchPlaceholder="Search campaigns"
      searchable={searchable}
      onRefresh={onRefresh}
      defaultOrderBy="name"
      minWidth="42rem"
      empty={emptyMessage}
      searchText={(row) => `${row.name} ${row.keyword} ${row.triggerType} ${accountLabel(accounts, row.accountId)}`}
    />
  );
}

export function InstagramSendTrendChart({
  days,
}: {
  days: { day: string; sent: number; failed: number }[];
}) {
  const max = Math.max(1, ...days.map((d) => d.sent + d.failed));
  if (days.length === 0) {
    return <p className="text-xs text-muted">No sends in the last 7 days.</p>;
  }

  return (
    <div className="flex h-24 items-end gap-1.5" aria-label="Sends per day, last 7 days">
      {days.map((d) => {
        const sentH = (d.sent / max) * 100;
        const failH = (d.failed / max) * 100;
        const label = d.day.slice(5);
        return (
          <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div className="flex w-full flex-1 flex-col justify-end gap-0.5">
              {d.failed > 0 ? (
                <div
                  className="w-full rounded-sm bg-red-500/70"
                  style={{ height: `${failH}%`, minHeight: d.failed ? 2 : 0 }}
                  title={`${d.failed} failed`}
                />
              ) : null}
              <div
                className="w-full rounded-sm bg-emerald-500/80"
                style={{ height: `${sentH}%`, minHeight: d.sent ? 3 : 0 }}
                title={`${d.sent} sent`}
              />
            </div>
            <span className="text-[9px] tabular-nums text-muted">{label}</span>
          </div>
        );
      })}
    </div>
  );
}