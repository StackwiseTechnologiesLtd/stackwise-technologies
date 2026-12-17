"use client";

import { ContentCalendarDayExpandModal } from "@/components/admin/content-calendar/ContentCalendarDayExpandModal";
import { ContentCalendarPostSheet } from "@/components/admin/content-calendar/ContentCalendarPostSheet";
import {
  CONTENT_CAL_DRAG_MIME,
  ContentCalendarDayItems,
  type ContentCalendarDayEntry,
} from "@/components/admin/content-calendar/ContentCalendarDayItems";
import {
  CalendarDayAddButton,
  StackwiseCalendar,
  type CalendarVisual,
} from "@/components/calendar";
import {
  fetchContentCalendarRange,
  invalidateContentCalendarCache,
  isContentCalendarCacheFresh,
  prefetchContentCalendarRange,
  readContentCalendarCache,
} from "@/lib/content-calendar/client-cache";
import {
  addDays,
  formatMonthYear,
  formatWeekRange,
  isoDateFromInstant,
  isoDateLocal,
  formatDayHeading,
  parseIsoDay,
  rangeForDay,
  rangeForMonth,
  rangeForWeek,
  startOfDay,
  weekDays,
} from "@/lib/content-calendar/dates";
import {
  contentCalendarChannelLabels,
  type ContentCalendarPostDetail,
} from "@/lib/content-calendar/types";
import { useToast } from "@/components/ToastProvider";
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useCallback, useMemo, useRef, useState, type DragEvent } from "react";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useMediaQuery } from "@/lib/use-media-query";
import { useRouter, useSearchParams } from "next/navigation";

import "./content-calendar.css";
import "@/components/calendar/stackwise-calendar.css";

type CalMode = "month" | "week" | "day";

const PHONE_MEDIA = "(max-width: 639px)";
const TABLET_MEDIA = "(max-width: 1023px)";

const TODAY = startOfDay(new Date());
const TODAY_ISO = isoDateLocal(TODAY);

function calendarDragId(event: DragEvent): string | null {
  const id =
    event.dataTransfer.getData(CONTENT_CAL_DRAG_MIME) || event.dataTransfer.getData("text/plain");
  return id.trim() || null;
}

function channelColor(channel: ContentCalendarPostDetail["channel"]): string {
  switch (channel) {
    case "instagram":
      return "#e85d8a";
    case "linkedin":
      return "#3b82f6";
    case "x":
      return "#a855f7";
    case "tiktok":
      return "#f97316";
    default:
      return "#94a3b8";
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function ContentCalendarPanel() {
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const deepLinkPostRef = useRef<string | null>(null);
  const [cursor, setCursor] = useState(() => startOfDay(new Date()));
  const isPhone = useMediaQuery(PHONE_MEDIA);
  const isTablet = useMediaQuery(TABLET_MEDIA);
  const userPickedMode = useRef(false);
  const [mode, setMode] = useState<CalMode>("month");

  useDeferredEffect(() => {
    if (userPickedMode.current) return;
    if (isPhone) setMode("day");
    else if (isTablet) setMode("week");
    else setMode("month");
  }, [isPhone, isTablet]);

  const setCalMode = useCallback((next: CalMode) => {
    userPickedMode.current = true;
    setMode(next);
  }, []);
  const [visual, setVisual] = useState<CalendarVisual>("studio");
  const [posts, setPosts] = useState<ContentCalendarPostDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dropTargetDay, setDropTargetDay] = useState<string | null>(null);
  const [draggingPostId, setDraggingPostId] = useState<string | null>(null);
  const skipClickRef = useRef(false);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState(TODAY_ISO);
  const [expandedDayIso, setExpandedDayIso] = useState<string | null>(null);
  const [showPrepared, setShowPrepared] = useState(false);

  const range = useMemo(() => {
    if (mode === "month") return rangeForMonth(cursor);
    if (mode === "week") return rangeForWeek(cursor);
    return rangeForDay(cursor);
  }, [cursor, mode]);

  const postsByDay = useMemo(() => {
    const map = new Map<string, ContentCalendarDayEntry[]>();
    const push = (iso: string, entry: ContentCalendarDayEntry) => {
      const list = map.get(iso) ?? [];
      list.push(entry);
      map.set(iso, list);
    };
    for (const p of posts) {
      const workOn = isoDateFromInstant(p.createdAt);
      const dueOn = p.scheduledOn;
      if (workOn === dueOn) {
        push(dueOn, { post: p, placement: "work" });
      } else {
        push(workOn, { post: p, placement: "work" });
        push(dueOn, { post: p, placement: "due" });
      }
    }
    return map;
  }, [posts]);

  const load = useCallback(
    async (options?: { force?: boolean }) => {
      const cached = readContentCalendarCache(range.from, range.to, showPrepared);
      const fresh = isContentCalendarCacheFresh(range.from, range.to, showPrepared);
      if (cached && !options?.force) {
        setPosts(cached);
        setLoading(false);
        if (fresh) return;
        setRefreshing(true);
      } else {
        setLoading(!cached);
      }
      setError(null);
      try {
        const next = await fetchContentCalendarRange(range.from, range.to, {
          force: options?.force,
          includePrepared: showPrepared,
        });
        setPosts(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Load failed");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range.from, range.to, showPrepared],
  );

  const clearPostQueryParam = useCallback(() => {
    if (!searchParams.get("post")) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("post");
    const q = params.toString();
    router.replace(q ? `/admin/content-calendar?${q}` : "/admin/content-calendar", {
      scroll: false,
    });
    deepLinkPostRef.current = null;
  }, [router, searchParams]);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    clearPostQueryParam();
  }, [clearPostQueryParam]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  useDeferredEffect(() => {
    const raw = searchParams.get("post")?.trim() ?? "";
    if (!raw) {
      deepLinkPostRef.current = null;
      return;
    }
    if (!UUID_RE.test(raw)) {
      toast.error("Invalid post link");
      clearPostQueryParam();
      return;
    }
    if (deepLinkPostRef.current === raw && sheetOpen && editId === raw) return;

    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/admin/content-calendar/posts/${raw}`);
        if (!res.ok) throw new Error("Not found");
        const post = (await res.json()) as ContentCalendarPostDetail;
        if (cancelled) return;
        setCursor(startOfDay(parseIsoDay(post.scheduledOn)));
        setDraftDate(post.scheduledOn);
        setEditId(post.id);
        setSheetOpen(true);
        deepLinkPostRef.current = post.id;
      } catch {
        if (cancelled) return;
        toast.error("Could not open that post");
        clearPostQueryParam();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, clearPostQueryParam, toast, sheetOpen, editId]);

  useDeferredEffect(() => {
    const prevCursor =
      mode === "month"
        ? new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
        : mode === "week"
          ? addDays(cursor, -7)
          : addDays(cursor, -1);
    const nextCursor =
      mode === "month"
        ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
        : mode === "week"
          ? addDays(cursor, 7)
          : addDays(cursor, 1);
    const prev =
      mode === "month"
        ? rangeForMonth(prevCursor)
        : mode === "week"
          ? rangeForWeek(prevCursor)
          : rangeForDay(prevCursor);
    const next =
      mode === "month"
        ? rangeForMonth(nextCursor)
        : mode === "week"
          ? rangeForWeek(nextCursor)
          : rangeForDay(nextCursor);
    prefetchContentCalendarRange(prev.from, prev.to, showPrepared);
    prefetchContentCalendarRange(next.from, next.to, showPrepared);
  }, [cursor, mode, showPrepared]);

  function openNew(iso: string) {
    setEditId(null);
    setDraftDate(iso);
    setSheetOpen(true);
  }

  function openEdit(id: string) {
    setEditId(id);
    const post = posts.find((p) => p.id === id);
    if (post) setDraftDate(post.scheduledOn);
    setSheetOpen(true);
  }

  function nav(step: number) {
    if (mode === "month") {
      setCursor((c) => new Date(c.getFullYear(), c.getMonth() + step, 1));
    } else if (mode === "week") {
      setCursor((c) => addDays(c, step * 7));
    } else {
      setCursor((c) => addDays(c, step));
    }
  }

  const headerLabel =
    mode === "month"
      ? formatMonthYear(cursor)
      : mode === "week"
        ? formatWeekRange(weekDays(cursor))
        : formatDayHeading(cursor);

  const channelsInView = useMemo(() => {
    const set = new Set(posts.map((p) => p.channel));
    return [...set];
  }, [posts]);

  const reschedulePost = useCallback(
    async (postId: string, scheduledOn: string) => {
      const post = posts.find((p) => p.id === postId);
      if (!post || post.scheduledOn === scheduledOn) return;

      const previous = posts;
      setPosts((list) =>
        list.map((p) => (p.id === postId ? { ...p, scheduledOn } : p)),
      );

      try {
        const res = await fetch(`/api/admin/content-calendar/posts/${postId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scheduledOn }),
        });
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error ?? "Move failed");
        }
        toast.toast(`Moved to ${scheduledOn}`);
      } catch (e) {
        setPosts(previous);
        toast.error(e instanceof Error ? e.message : "Could not move post");
      }
    },
    [posts, toast],
  );

  const onDayDragOver = useCallback((event: DragEvent, dayIso: string) => {
    const types = [...event.dataTransfer.types];
    if (!types.includes(CONTENT_CAL_DRAG_MIME) && !types.includes("text/plain")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTargetDay(dayIso);
  }, []);

  const onDayDrop = useCallback(
    (event: DragEvent, dayIso: string) => {
      event.preventDefault();
      setDropTargetDay(null);
      const postId = calendarDragId(event);
      if (!postId) return;
      skipClickRef.current = true;
      void reschedulePost(postId, dayIso);
    },
    [reschedulePost],
  );

  const clearDropTarget = useCallback(() => {
    setDropTargetDay(null);
  }, []);

  const drag = {
    dropTargetDay,
    draggingPostId,
    setDraggingPostId,
    skipClickRef,
    onDayDragOver,
    onDayDrop,
    clearDropTarget,
    dragMime: CONTENT_CAL_DRAG_MIME,
  };

  const dnd = {
    dropTargetDay,
    onDayDragOver,
    onDayDrop,
    clearDropTarget,
  };

  return (
    <div
      className={`content-cal-root ${visual === "scrapbook" ? "content-cal-scrapbook" : ""}`}
    >
      <section className="content-cal-panel">
        <CalendarToolbar
          headerLabel={headerLabel}
          mode={mode}
          visual={visual}
          loading={loading}
          refreshing={refreshing}
          showPrepared={showPrepared}
          onShowPreparedChange={setShowPrepared}
          onToday={() => setCursor(startOfDay(new Date()))}
          onPrev={() => nav(-1)}
          onNext={() => nav(1)}
          onMode={setCalMode}
          compactToolbar={isPhone}
          onVisual={setVisual}
          onNew={() => openNew(TODAY_ISO)}
          channels={channelsInView}
        />

        {error ? (
          <p className="border-b border-red-500/25 bg-red-500/10 px-4 py-3 text-sm sm:px-5">
            {error}
          </p>
        ) : null}

        <div
          className={`content-cal-surface ${loading && posts.length === 0 ? "opacity-60" : ""} ${refreshing ? "opacity-[0.97]" : ""}`}
        >
          <StackwiseCalendar
            cursor={cursor}
            view={mode}
            visual={visual}
            minMonthRowHeight={
              visual === "scrapbook"
                ? isPhone
                  ? "9.5rem"
                  : "12.5rem"
                : "7.5rem"
            }
            dayActions={(iso) => <CalendarDayAddButton iso={iso} onNew={openNew} />}
            renderDayBody={(ctx) => {
              const items = postsByDay.get(ctx.iso) ?? [];
              if ((mode === "week" || mode === "day") && items.length === 0) {
                return <span className="px-2 py-1 text-xs text-muted">No posts</span>;
              }
              return (
                <ContentCalendarDayItems
                  items={items}
                  visual={visual}
                  drag={drag}
                  onOpen={openEdit}
                  onExpand={() => setExpandedDayIso(ctx.iso)}
                  maxVisible={mode === "day" ? 24 : mode === "week" ? 12 : 3}
                  scrapbookLayout={mode === "month" ? "stack" : "spread"}
                />
              );
            }}
            dnd={dnd}
          />
        </div>
      </section>

      {expandedDayIso ? (
        <ContentCalendarDayExpandModal
          dayIso={expandedDayIso}
          items={postsByDay.get(expandedDayIso) ?? []}
          drag={drag}
          onClose={() => setExpandedDayIso(null)}
          onOpenPost={openEdit}
          onNewPost={openNew}
        />
      ) : null}

      {sheetOpen ? (
        <ContentCalendarPostSheet
          key={editId ?? `new-${draftDate}`}
          postId={editId}
          scheduledOn={draftDate}
          onClose={closeSheet}
          onSaved={(createdId) => {
            if (createdId) setEditId(createdId);
            invalidateContentCalendarCache(range.from, range.to);
            void load({ force: true });
          }}
          onDeleted={() => {
            setEditId(null);
            invalidateContentCalendarCache(range.from, range.to);
            void load({ force: true });
          }}
        />
      ) : null}
    </div>
  );
}

function CalendarToolbar({
  headerLabel,
  mode,
  visual,
  loading,
  refreshing,
  showPrepared,
  onShowPreparedChange,
  onToday,
  onPrev,
  onNext,
  onMode,
  onVisual,
  onNew,
  channels,
  compactToolbar,
}: {
  headerLabel: string;
  mode: CalMode;
  visual: CalendarVisual;
  loading: boolean;
  refreshing: boolean;
  showPrepared: boolean;
  onShowPreparedChange: (v: boolean) => void;
  onToday: () => void;
  onPrev: () => void;
  onNext: () => void;
  onMode: (m: CalMode) => void;
  onVisual: (v: CalendarVisual) => void;
  onNew: () => void;
  channels: ContentCalendarPostDetail["channel"][];
  compactToolbar?: boolean;
}) {
  return (
    <div className={`content-cal-panel-head ${compactToolbar ? "content-cal-panel-head--compact" : ""}`}>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
        <button type="button" className={ADMIN_BTN_SECONDARY} onClick={onToday}>
          Today
        </button>
        <div className="flex overflow-hidden rounded-md border border-[var(--admin-border)]">
          <button type="button" className="content-cal-nav-btn" onClick={onPrev} aria-label="Previous">
            ‹
          </button>
          <button type="button" className="content-cal-nav-btn" onClick={onNext} aria-label="Next">
            ›
          </button>
        </div>
        <p
          className="min-w-0 flex-1 basis-full text-sm font-semibold tracking-tight text-foreground sm:basis-auto sm:flex-none"
          aria-live="polite"
        >
          {headerLabel}
          {loading ? (
            <span className="ml-2 text-xs font-normal text-muted">Loading…</span>
          ) : refreshing ? (
            <span className="ml-2 text-xs font-normal text-muted">Updating…</span>
          ) : null}
        </p>
        <div className="hidden flex-wrap items-center gap-3 text-[11px] text-muted lg:flex">
          <span className="inline-flex items-center gap-1.5" title="Create / work on this day">
            <span className="content-cal-legend-frame content-cal-legend-frame--work" />
            Creating
          </span>
          <span className="inline-flex items-center gap-1.5" title="Scheduled publish day">
            <span className="content-cal-legend-frame content-cal-legend-frame--due" />
            Due
          </span>
          <span className="inline-flex items-center gap-1.5" title="Validated — production started">
            <span className="content-cal-legend-frame content-cal-legend-frame--progress" />
            In progress
          </span>
          {channels.length > 0
            ? channels.slice(0, 4).map((ch) => (
                <span key={ch} className="inline-flex items-center gap-1.5">
                  <span
                    className="content-cal-legend-dot"
                    style={{ background: channelColor(ch) }}
                  />
                  {contentCalendarChannelLabels[ch]}
                </span>
              ))
            : null}
        </div>
        <div className="content-cal-seg flex overflow-hidden rounded-md border border-[var(--admin-border)] text-xs">
          <button
            type="button"
            className={mode === "day" ? "on" : ""}
            onClick={() => onMode("day")}
            aria-label="Day view"
          >
            Day
          </button>
          <button
            type="button"
            className={mode === "week" ? "on" : ""}
            onClick={() => onMode("week")}
            aria-label="Week view"
          >
            Week
          </button>
          <button
            type="button"
            className={mode === "month" ? "on" : ""}
            onClick={() => onMode("month")}
            aria-label="Month view"
          >
            Month
          </button>
        </div>
        <div
          className={
            compactToolbar
              ? "content-cal-toolbar-scroll basis-full"
              : "flex flex-wrap items-center gap-2"
          }
        >
          {!compactToolbar ? (
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <input
                type="checkbox"
                checked={showPrepared}
                onChange={(e) => onShowPreparedChange(e.target.checked)}
                className="size-3.5 rounded border-[var(--admin-border)]"
              />
              Show prepared
            </label>
          ) : null}
          <div className="content-cal-seg flex overflow-hidden rounded-md border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              className={visual === "studio" ? "on" : ""}
              onClick={() => onVisual("studio")}
            >
              Studio
            </button>
            <button
              type="button"
              className={visual === "scrapbook" ? "on" : ""}
              onClick={() => onVisual("scrapbook")}
            >
              Scrapbook
            </button>
          </div>
          {compactToolbar ? (
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <input
                type="checkbox"
                checked={showPrepared}
                onChange={(e) => onShowPreparedChange(e.target.checked)}
                className="size-4 rounded border-[var(--admin-border)]"
              />
              Prepared
            </label>
          ) : null}
        </div>
      </div>
      <span className="hidden flex-1 sm:inline" />
      <button
        type="button"
        className={`${ADMIN_BTN_PRIMARY} w-full sm:w-auto`}
        onClick={onNew}
      >
        + New post
      </button>
    </div>
  );
}