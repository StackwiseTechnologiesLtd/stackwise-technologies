"use client";

import { AdminDataTable, type AdminTableColumn } from "@/components/admin/AdminDataTable";
import { ContentCalendarPostSheet } from "@/components/admin/content-calendar/ContentCalendarPostSheet";
import {
  contentCalendarChannelLabels,
  contentCalendarChannels,
  type ContentCalendarPost,
} from "@/lib/content-calendar/types";
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useToast } from "@/components/ToastProvider";
import { useCallback, useMemo, useState } from "react";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { StackwiseSelect } from "@/components/stackwise";

type BacklogRow = ContentCalendarPost;

const PAGE_SIZE = 25;

export function ContentCalendarBacklogPanel() {
  const toast = useToast();
  const [rows, setRows] = useState<BacklogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [channel, setChannel] = useState<"all" | (typeof contentCalendarChannels)[number]>(
    "all",
  );
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [promoting, setPromoting] = useState(false);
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
      const data = (await res.json()) as { posts: BacklogRow[]; total: number };
      setRows(data.posts);
      setTotal(data.total);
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

  async function promoteSelected() {
    const ids = [...selected];
    if (ids.length === 0) {
      toast.error("Select at least one post");
      return;
    }
    setPromoting(true);
    try {
      const res = await fetch("/api/admin/content-calendar/backlog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = (await res.json()) as { promoted?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Promote failed");
      toast.success(
        data.promoted === 1
          ? "1 post is on the calendar"
          : `${data.promoted ?? 0} posts are on the calendar`,
      );
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Promote failed");
    } finally {
      setPromoting(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Prepared posts from scripts (e.g. December plan) live here until you promote them. The
        calendar grid only shows <strong className="font-medium text-foreground">On calendar</strong>{" "}
        and <strong className="font-medium text-foreground">Published</strong> posts.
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
            : "No prepared posts — run a plan script or save as Prepared."
        }
        serverPage={{
          page,
          pageSize: PAGE_SIZE,
          totalItems: total,
          onPageChange: setPage,
        }}
        searchText={(row) => `${row.title} ${row.script} ${row.notes}`}
        searchPlaceholder="Search prepared posts"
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
              className={ADMIN_BTN_PRIMARY}
              disabled={promoting || selected.size === 0}
              onClick={() => void promoteSelected()}
            >
              {promoting ? "Promoting…" : "Add to calendar"}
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
          onSaved={() => void load()}
          onDeleted={() => {
            setSheetOpen(false);
            setEditId(null);
            void load();
          }}
        />
      ) : null}
    </div>
  );
}