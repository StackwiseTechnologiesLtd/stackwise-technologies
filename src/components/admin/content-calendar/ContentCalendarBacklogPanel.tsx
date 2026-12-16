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

type BacklogRow = ContentCalendarPost;

const PAGE_SIZE = 25;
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
        limit: String(PAGE_SIZE),
        offset: String((page - 1) * PAGE_SIZE),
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
  }, [page, channel, toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  const columns = useMemo((): AdminTableColumn<BacklogRow>[] => {
    return [
      {
        id: "pick",
        label: "",
        className: "w-10",
        render: (row) => (
          <input
            type="checkbox"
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
        sortValue: (row) => backlogKind(row),
        render: (row) =>
          backlogKind(row) === "missed" ? (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Missed</span>
          ) : (
            <span className="text-xs text-muted">Prepared</span>
          ),
      },
      {
        id: "title",
        label: "Title",
        sortValue: (row) => row.title,
        render: (row) => (
          <span className="line-clamp-2 font-medium text-foreground">{row.title}</span>
        ),
      },
      {
        id: "channel",
        label: "Channel",
        sortValue: (row) => row.channel,
        render: (row) => contentCalendarChannelLabels[row.channel],
      },
      {
        id: "status",
        label: "Status",
        sortValue: (row) => row.status,
        render: (row) => contentCalendarStatusLabels[row.status],
      },
      {
        id: "planned",
        label: "Planned date",
        sortValue: (row) => row.scheduledOn,
        render: (row) => (
          <span className="tabular-nums text-muted">
            {row.scheduledOn}
            {row.scheduledTime ? ` ${row.scheduledTime}` : ""}
          </span>
        ),
      },
      {
        id: "script",
        label: "Script",
        render: (row) => (
          <span className="line-clamp-2 text-xs text-muted">{row.script.trim() || "—"}</span>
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

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Scripts and slots that are not on the live grid: <span className="text-foreground">Prepared</span>{" "}
        from plans, plus <span className="text-foreground">Missed</span> committed posts past their publish
        date (open a row to set a new date, then commit). The calendar only shows current or future committed
        slots.
        {missedCount > 0 ? (
          <span className="mt-1 block text-amber-800 dark:text-amber-300">
            {missedCount} missed slot{missedCount === 1 ? "" : "s"} listed first below.
          </span>
        ) : null}
      </p>

      <AdminDataTable
        rows={rows}
        rowKey={(row) => row.id}
        columns={columns}
        defaultOrderBy="planned"
        pageSize={PAGE_SIZE}
        empty={
          loading
            ? "Loading…"
            : "Nothing in the backlog — plans land here as Prepared; missed dates show up automatically."
        }
        serverPage={{
          page,
          pageSize: PAGE_SIZE,
          totalItems: total,
          onPageChange: setPage,
        }}
        searchText={(row) => `${row.title} ${row.script} ${row.notes}`}
        searchPlaceholder="Search backlog"
        onRefresh={load}
        onRowClick={(row) => {
          setEditId(row.id);
          setSheetOpen(true);
        }}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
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
        }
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