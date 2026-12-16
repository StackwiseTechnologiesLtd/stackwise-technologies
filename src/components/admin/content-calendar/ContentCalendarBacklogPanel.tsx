"use client";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/AdminDataTable";
import { ContentCalendarPostSheet } from "@/components/admin/content-calendar/ContentCalendarPostSheet";
import {
  contentCalendarChannelLabels,
  contentCalendarChannels,
  contentCalendarStatusLabels,
  type ContentCalendarPost,
} from "@/lib/content-calendar/types";
import { isMissedOnPublishDate } from "@/lib/content-calendar/expired-posts";
import { isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { invalidateContentCalendarCache } from "@/lib/content-calendar/client-cache";
import { useToast } from "@/components/ToastProvider";
import { useCallback, useMemo, useState } from "react";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { StackwiseSelect } from "@/components/stackwise";

import "./content-calendar.css";

type BacklogRow = ContentCalendarPost;

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const TODAY_ISO = isoDateLocal(startOfDay(new Date()));

function backlogKind(row: BacklogRow): "missed" | "prepared" {
  return isMissedOnPublishDate(row, TODAY_ISO) ? "missed" : "prepared";
}

export function ContentCalendarBacklogPanel() {
  const toast = useToast();
  const [rows, setRows] = useState<BacklogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [missedCount, setMissedCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [channel, setChannel] = useState<"all" | (typeof contentCalendarChannels)[number]>(
    "all",
  );
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<"start" | "schedule" | "prepare" | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        limit: String(pageSize),
        offset: String((page - 1) * pageSize),
      });
      if (channel !== "all") q.set("channel", channel);
      const res = await fetch(`/api/admin/content-calendar/backlog?${q}`, {
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error("Could not load backlog");
      const data = (await res.json()) as {
        posts: BacklogRow[];
        total: number;
        missedCount?: number;
      };
      setRows(data.posts);
      setTotal(data.total);
      setMissedCount(data.missedCount ?? 0);
      setSelected(new Set());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, channel, toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const columns = useMemo((): AdminTableColumn<BacklogRow>[] => {
    return [
      {
        id: "pick",
        label: "",
        width: "2.75rem",
        className: "w-[2.75rem] max-w-[2.75rem]",
        render: (row) => (
          <input
            type="checkbox"
            className="size-4 rounded border-[var(--admin-border)]"
            checked={selected.has(row.id)}
            aria-label={`Select ${row.title}`}
            onChange={(e) => {
              e.stopPropagation();
              setSelected((prev) => {
                const next = new Set(prev);
                if (e.target.checked) next.add(row.id);
                else next.delete(row.id);
                return next;
              });
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ),
      },
      {
        id: "kind",
        label: "Type",
        width: "5.5rem",
        className: "w-[5.5rem] max-w-[5.5rem]",
        sortValue: (row) => backlogKind(row),
        render: (row) =>
          backlogKind(row) === "missed" ? (
            <span className="content-cal-backlog-pill content-cal-backlog-pill--missed">Missed</span>
          ) : (
            <span className="content-cal-backlog-pill">Prepared</span>
          ),
      },
      {
        id: "title",
        label: "Title",
        width: "18%",
        className: "min-w-0",
        sortValue: (row) => row.title,
        render: (row) => (
          <span className="block truncate font-medium text-foreground" title={row.title}>
            {row.title}
          </span>
        ),
      },
      {
        id: "channel",
        label: "Channel",
        width: "6.25rem",
        className: "w-[6.25rem] max-w-[6.25rem] whitespace-nowrap text-muted",
        sortValue: (row) => row.channel,
        render: (row) => contentCalendarChannelLabels[row.channel],
      },
      {
        id: "status",
        label: "Status",
        width: "7.25rem",
        className: "w-[7.25rem] max-w-[7.25rem] whitespace-nowrap text-xs text-muted",
        sortValue: (row) => row.status,
        render: (row) => contentCalendarStatusLabels[row.status],
      },
      {
        id: "planned",
        label: "Planned",
        width: "8.5rem",
        className: "w-[8.5rem] max-w-[8.5rem] whitespace-nowrap tabular-nums text-xs text-muted",
        sortValue: (row) => row.scheduledOn,
        render: (row) => (
          <>
            <span className="block">{row.scheduledOn}</span>
            {row.scheduledTime ? (
              <span className="block text-[11px] opacity-80">{row.scheduledTime}</span>
            ) : null}
          </>
        ),
      },
      {
        id: "script",
        label: "Script",
        className: "min-w-0",
        render: (row) => (
          <span
            className="line-clamp-2 text-xs leading-snug text-muted"
            title={row.script.trim() || undefined}
          >
            {row.script.trim() || "—"}
          </span>
        ),
      },
    ];
  }, [selected]);

  async function batchAction(action: "start" | "schedule" | "prepare") {
    const ids = [...selected];
    if (ids.length === 0) {
      toast.error("Select at least one post");
      return;
    }
    setBusy(action);
    try {
      const res = await fetch("/api/admin/content-calendar/backlog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action }),
      });
      const data = (await res.json()) as { updated?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      const n = data.updated ?? 0;
      if (action === "start") {
        toast.success(n === 1 ? "1 post marked in progress" : `${n} posts marked in progress`);
      } else if (action === "prepare") {
        toast.success(n === 1 ? "1 post returned to prepared" : `${n} posts returned to prepared`);
      } else {
        toast.success(
          n === 1 ? "1 post committed on the calendar" : `${n} posts committed on the calendar`,
        );
      }
      invalidateContentCalendarCache();
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(null);
    }
  }

  const batchToolbar = (
    <div className="content-cal-backlog-bar">
      <div className="content-cal-backlog-channel">
        <StackwiseSelect<"all" | (typeof contentCalendarChannels)[number]>
          aria-label="Channel"
          value={channel}
          onChange={(v) => {
            setChannel(v);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All channels" },
            ...contentCalendarChannels.map((ch) => ({
              value: ch,
              label: contentCalendarChannelLabels[ch],
            })),
          ]}
        />
      </div>
      <div className="content-cal-backlog-batch">
      <button
        type="button"
        className={ADMIN_BTN_SECONDARY}
        disabled={selected.size === 0}
        onClick={() => setSelected(new Set(rows.map((r) => r.id)))}
      >
        Select page
      </button>
      <button
        type="button"
        className={ADMIN_BTN_SECONDARY}
        disabled={busy !== null || selected.size === 0}
        onClick={() => void batchAction("prepare")}
      >
        {busy === "prepare" ? "Updating…" : "Return to prepared"}
      </button>
      <button
        type="button"
        className={ADMIN_BTN_SECONDARY}
        disabled={busy !== null || selected.size === 0}
        onClick={() => void batchAction("start")}
      >
        {busy === "start" ? "Starting…" : "Start work"}
      </button>
      <button
        type="button"
        className={ADMIN_BTN_PRIMARY}
        disabled={busy !== null || selected.size === 0}
        onClick={() => void batchAction("schedule")}
      >
        {busy === "schedule" ? "Saving…" : "Commit to calendar"}
      </button>
      </div>
    </div>
  );

  return (
    <div className="content-cal-backlog">
      <div className="content-cal-backlog-intro">
        <p>
          Scripts and slots that are not on the live grid: prepared inventory from plans, plus missed
          committed posts (open a row to set a new date, then commit).
        </p>
        {missedCount > 0 ? (
          <p className="content-cal-backlog-missed-note">
            {missedCount} missed slot{missedCount === 1 ? "" : "s"} sort to the top of the table.
          </p>
        ) : null}
      </div>

      <AdminDataTable
        rows={rows}
        rowKey={(row) => row.id}
        columns={columns}
        defaultOrderBy="planned"
        pageSize={pageSize}
        fixedLayout
        dense
        minWidth="100%"
        empty={
          loading
            ? "Loading…"
            : "Nothing in the backlog — plans land here as Prepared; missed dates show up automatically."
        }
        serverPage={{
          page,
          pageSize,
          totalItems: total,
          onPageChange: setPage,
          onPageSizeChange: setPageSize,
          pageSizeOptions: PAGE_SIZE_OPTIONS,
        }}
        searchText={(row) => `${row.title} ${row.script} ${row.notes}`}
        searchPlaceholder="Search backlog"
        onRefresh={load}
        onRowClick={(row) => {
          setEditId(row.id);
          setSheetOpen(true);
        }}
        header={batchToolbar}
      />

      {sheetOpen && editId ? (
        <ContentCalendarPostSheet
          key={editId}
          postId={editId}
          scheduledOn={rows.find((r) => r.id === editId)?.scheduledOn ?? ""}
          onClose={() => {
            setSheetOpen(false);
            setEditId(null);
          }}
          onSaved={() => {
            invalidateContentCalendarCache();
            void load();
          }}
          onDeleted={() => {
            setSheetOpen(false);
            setEditId(null);
            invalidateContentCalendarCache();
            void load();
          }}
        />
      ) : null}
    </div>
  );
}