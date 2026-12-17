"use client";

import type { CalendarVisual } from "@/components/calendar/types";
import {
  contentCalendarAssetMediaUrl,
  isGalleryImageAsset,
} from "@/lib/content-calendar/asset-ui";
import type { ContentCalendarPostDetail } from "@/lib/content-calendar/types";
import { BTN_PRESS } from "@/lib/ui/buttons";
import {
  type CSSProperties,
  type DragEvent,
  type MutableRefObject,
  type TouchEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export const CONTENT_CAL_DRAG_MIME = "application/x-stackwise-content-post";

export type ContentCalendarPlacement = "work" | "due";

export type ContentCalendarDayEntry = {
  post: ContentCalendarPostDetail;
  placement: ContentCalendarPlacement;
};

export type ContentCalendarDragCallbacks = {
  dropTargetDay: string | null;
  draggingPostId: string | null;
  setDraggingPostId: (id: string | null) => void;
  skipClickRef: MutableRefObject<boolean>;
  onDayDragOver: (event: DragEvent, dayIso: string) => void;
  onDayDrop: (event: DragEvent, dayIso: string) => void;
  clearDropTarget: () => void;
  dragMime: string;
};

function tiltFromId(id: string, span = 7): string {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h + id.charCodeAt(i) * 17) % 100;
  return `${(h % span) - Math.floor(span / 2)}deg`;
}

function firstImageAsset(post: ContentCalendarPostDetail) {
  return post.assets.find((a) => isGalleryImageAsset(a));
}

function adminAssetFileUrl(assetId: string): string {
  return `/api/admin/content-calendar/assets/${assetId}/file`;
}

function assetThumbSrc(asset: ContentCalendarPostDetail["assets"][number]): string {
  return contentCalendarAssetMediaUrl(asset, adminAssetFileUrl);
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

export function ContentCalendarDayItems({
  items,
  visual,
  drag,
  onOpen,
  onExpand,
  maxVisible = 3,
  scrapbookLayout = "stack",
}: {
  items: ContentCalendarDayEntry[];
  visual: CalendarVisual;
  drag: ContentCalendarDragCallbacks;
  onOpen: (id: string) => void;
  /** Opens scrapbook day modal instead of jumping to the first post. */
  onExpand?: () => void;
  maxVisible?: number;
  /** Month cells: overlapping stack; week/day/modal: spread grid. */
  scrapbookLayout?: "stack" | "spread";
}) {
  if (items.length === 0) return null;

  const scrapbook = visual === "scrapbook";
  const visibleLimit = Math.min(items.length, maxVisible);
  const visible = items.slice(0, visibleLimit);

  const moreButton =
    items.length > visible.length ? (
      <button
        type="button"
        className="sw-cal-day-more"
        onClick={() => (onExpand ? onExpand() : onOpen(items[0].post.id))}
      >
        +{items.length - visible.length} more
      </button>
    ) : null;

  if (scrapbook) {
    const scrapCards = visible.map((entry, index) => (
      <ScrapbookPostCard
        key={`${entry.post.id}-${entry.placement}`}
        post={entry.post}
        placement={entry.placement}
        stackIndex={scrapbookLayout === "stack" ? index : undefined}
        stacked={scrapbookLayout === "stack"}
        drag={drag}
        onOpen={() => {
          if (drag.skipClickRef.current) {
            drag.skipClickRef.current = false;
            return;
          }
          onOpen(entry.post.id);
        }}
      />
    ));

    if (scrapbookLayout === "stack") {
      return (
        <ScrapbookDayStack
          items={items}
          drag={drag}
          onOpen={onOpen}
          onExpand={onExpand}
        />
      );
    }

    return (
      <>
        {scrapCards}
        {moreButton}
      </>
    );
  }

  return (
    <>
      {visible.map((entry) => (
        <StudioPostChip
          key={`${entry.post.id}-${entry.placement}`}
          post={entry.post}
          placement={entry.placement}
          drag={drag}
          onOpen={() => {
            if (drag.skipClickRef.current) {
              drag.skipClickRef.current = false;
              return;
            }
            onOpen(entry.post.id);
          }}
        />
      ))}
      {moreButton}
    </>
  );
}

const SCRAPBOOK_STACK_LAYERS = 3;

function ScrapbookDayStack({
  items,
  drag,
  onOpen,
  onExpand,
}: {
  items: ContentCalendarDayEntry[];
  drag: ContentCalendarDragCallbacks;
  onOpen: (id: string) => void;
  onExpand?: () => void;
}) {
  const count = items.length;
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const safeActive = count > 0 ? active % count : 0;

  const cycle = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      setActive((i) => (i + delta + count * 8) % count);
    },
    [count],
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || count <= 1) return;
    const onWheel = (event: WheelEvent) => {
      event.stopPropagation();
      if (Math.abs(event.deltaY) < 10) return;
      event.preventDefault();
      cycle(event.deltaY > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [count, cycle]);

  const layers = Math.min(SCRAPBOOK_STACK_LAYERS, count);

  const onTouchStart = (event: TouchEvent) => {
    if (count <= 1) return;
    const t = event.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (event: TouchEvent) => {
    if (count <= 1) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const t = event.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy)) return;
    cycle(dx < 0 ? 1 : -1);
  };

  return (
    <div
      ref={wrapRef}
      className="sw-cal-day-stack-wrap"
      tabIndex={count > 1 ? 0 : undefined}
      role={count > 1 ? "group" : undefined}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-label={
        count > 1
          ? `Posts for this day, ${safeActive + 1} of ${count}. Swipe, arrow keys, or scroll to flip the stack.`
          : undefined
      }
      onKeyDown={
        count > 1
          ? (event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                event.preventDefault();
                event.stopPropagation();
                cycle(1);
              } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                event.preventDefault();
                event.stopPropagation();
                cycle(-1);
              }
            }
          : undefined
      }
    >
      <div
        className="sw-cal-day-stack sw-cal-day-stack--deck"
        style={{ "--stack-depth": layers } as CSSProperties}
      >
        {Array.from({ length: layers }, (_, layer) => {
          const entry = items[(safeActive + layer) % count]!;
          const stackIndex = layers - 1 - layer;
          const isFront = layer === 0;
          return (
            <ScrapbookPostCard
              key={entry.post.id}
              post={entry.post}
              placement={entry.placement}
              stackIndex={stackIndex}
              stacked
              isFront={isFront}
              drag={drag}
              onOpen={() => {
                if (drag.skipClickRef.current) {
                  drag.skipClickRef.current = false;
                  return;
                }
                onOpen(entry.post.id);
              }}
              onBringForward={
                isFront
                  ? undefined
                  : () => {
                      setActive((safeActive + layer) % count);
                    }
              }
            />
          );
        })}
      </div>

      {count > 1 ? (
        <div
          className="sw-cal-day-stack-ctrl"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className={`sw-cal-day-stack-flip ${BTN_PRESS}`}
            aria-label="Previous post"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              cycle(-1);
            }}
          >
            ‹
          </button>
          <span className="sw-cal-day-stack-pos" aria-live="polite">
            {safeActive + 1}/{count}
          </span>
          <button
            type="button"
            className={`sw-cal-day-stack-flip ${BTN_PRESS}`}
            aria-label="Next post"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              cycle(1);
            }}
          >
            ›
          </button>
        </div>
      ) : null}

      {count > SCRAPBOOK_STACK_LAYERS && onExpand ? (
        <button
          type="button"
          className="sw-cal-day-more"
          onClick={(e) => {
            e.stopPropagation();
            onExpand();
          }}
        >
          View all {count}
        </button>
      ) : null}
    </div>
  );
}

function placementClass(placement: ContentCalendarPlacement): string {
  return placement === "due" ? "sw-cal-placement--due" : "sw-cal-placement--work";
}

function chipStatusClass(
  status: ContentCalendarPostDetail["status"],
  placement: ContentCalendarPlacement,
): string {
  if (status === "in_progress") return "in-progress";
  if (status === "draft" && placement === "work") return "draft";
  return "";
}

function ScrapbookPostCard({
  post,
  placement,
  stackIndex = 0,
  stacked = false,
  isFront = true,
  drag,
  onOpen,
  onBringForward,
}: {
  post: ContentCalendarPostDetail;
  placement: ContentCalendarPlacement;
  stackIndex?: number;
  stacked?: boolean;
  isFront?: boolean;
  drag: ContentCalendarDragCallbacks;
  onOpen: () => void;
  onBringForward?: () => void;
}) {
  const thumb = firstImageAsset(post);
  const accent = post.accent || channelColor(post.channel);
  const dragging = drag.draggingPostId === post.id;
  const stackTilt = stacked
    ? tiltFromId(`${post.id}-${stackIndex}`, 5)
    : tiltFromId(post.id);
  const stackStyle = stacked
    ? ({
        "--polaroid-tilt": stackTilt,
        "--stack-index": stackIndex,
        opacity: dragging ? 0.45 : 1,
      } as CSSProperties)
    : ({
        "--polaroid-tilt": stackTilt,
        opacity: dragging ? 0.45 : 1,
      } as CSSProperties);
  const stackClass = stacked ? " sw-cal-stack-card" : "";
  const openHandler = () => {
    if (onBringForward) {
      onBringForward();
      return;
    }
    onOpen();
  };

  if (thumb) {
    return (
      <button
        type="button"
        draggable={placement === "due" && isFront}
        data-stack-front={isFront ? "true" : "false"}
        className={`sw-cal-polaroid${stackClass} ${placementClass(placement)} ${dragging ? "dragging" : ""} ${isFront ? "" : "sw-cal-stack-card--peek"}`}
        style={stackStyle}
        onClick={openHandler}
        onDragStart={(e) => {
          e.dataTransfer.setData(drag.dragMime, post.id);
          e.dataTransfer.setData("text/plain", post.id);
          e.dataTransfer.effectAllowed = "move";
          drag.setDraggingPostId(post.id);
        }}
        onDragEnd={() => {
          drag.setDraggingPostId(null);
          drag.clearDropTarget();
        }}
        title={post.title}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetThumbSrc(thumb)} alt="" loading="lazy" decoding="async" />
        <span className="sw-cal-polaroid-cap">{post.title.replace(/^\[sample\]\s*/, "")}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      draggable={placement === "due" && isFront}
      data-stack-front={isFront ? "true" : "false"}
      className={`sw-cal-scrap-note${stackClass} ${placementClass(placement)} ${dragging ? "opacity-45" : ""} ${isFront ? "" : "sw-cal-stack-card--peek"}`}
      style={
        {
          ...stackStyle,
          "--post-accent": accent,
          "--note-tilt": stackTilt,
        } as CSSProperties
      }
      onClick={openHandler}
      title={isFront ? post.title : `${post.title} — bring to front`}
      onDragStart={(e) => {
        e.dataTransfer.setData(drag.dragMime, post.id);
        e.dataTransfer.setData("text/plain", post.id);
        e.dataTransfer.effectAllowed = "move";
        drag.setDraggingPostId(post.id);
      }}
      onDragEnd={() => {
        drag.setDraggingPostId(null);
        drag.clearDropTarget();
      }}
    >
      {post.scheduledTime ? (
        <span className="sw-cal-scrap-note-time">{post.scheduledTime}</span>
      ) : null}
      {post.title.replace(/^\[sample\]\s*/, "")}
    </button>
  );
}

function StudioPostChip({
  post,
  placement,
  drag,
  onOpen,
}: {
  post: ContentCalendarPostDetail;
  placement: ContentCalendarPlacement;
  drag: ContentCalendarDragCallbacks;
  onOpen: () => void;
}) {
  const c = post.accent || channelColor(post.channel);
  const thumb = firstImageAsset(post);
  const dragging = drag.draggingPostId === post.id;

  return (
    <button
      type="button"
      draggable={placement === "due"}
      className={`sw-cal-chip ${placementClass(placement)} ${chipStatusClass(post.status, placement)} ${dragging ? "dragging" : ""}`}
      style={{ "--post-accent": c } as CSSProperties}
      onClick={onOpen}
      onDragStart={(e) => {
        e.dataTransfer.setData(drag.dragMime, post.id);
        e.dataTransfer.setData("text/plain", post.id);
        e.dataTransfer.effectAllowed = "move";
        drag.setDraggingPostId(post.id);
      }}
      onDragEnd={() => {
        drag.setDraggingPostId(null);
        drag.clearDropTarget();
      }}
      title={post.title}
    >
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="sw-cal-chip-thumb"
          src={assetThumbSrc(thumb)}
          alt=""
          loading="lazy"
          decoding="async"
        />
      ) : null}
      <span className="min-w-0 flex-1 truncate">
        {post.scheduledTime ? (
          <span className="mr-1 tabular-nums opacity-75">{post.scheduledTime}</span>
        ) : null}
        {post.title}
      </span>
    </button>
  );
}