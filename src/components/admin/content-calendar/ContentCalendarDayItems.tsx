"use client";

import type { CalendarVisual } from "@/components/calendar/types";
import {
  contentCalendarAssetMediaUrl,
  isGalleryImageAsset,
} from "@/lib/content-calendar/asset-ui";
import type { ContentCalendarPostDetail } from "@/lib/content-calendar/types";
import type { CSSProperties, DragEvent, MutableRefObject } from "react";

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
        <div className="sw-cal-day-stack-wrap">
          <div
            className="sw-cal-day-stack"
            style={{ "--stack-depth": visible.length } as CSSProperties}
          >
            {scrapCards}
          </div>
          {moreButton}
        </div>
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
  drag,
  onOpen,
}: {
  post: ContentCalendarPostDetail;
  placement: ContentCalendarPlacement;
  stackIndex?: number;
  stacked?: boolean;
  drag: ContentCalendarDragCallbacks;
  onOpen: () => void;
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

  if (thumb) {
    return (
      <button
        type="button"
        draggable={placement === "due"}
        className={`sw-cal-polaroid${stackClass} ${placementClass(placement)} ${dragging ? "dragging" : ""}`}
        style={stackStyle}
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={assetThumbSrc(thumb)} alt="" loading="lazy" decoding="async" />
        <span className="sw-cal-polaroid-cap">{post.title.replace(/^\[sample\]\s*/, "")}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      draggable={placement === "due"}
      className={`sw-cal-scrap-note${stackClass} ${placementClass(placement)} ${dragging ? "opacity-45" : ""}`}
      style={
        {
          ...stackStyle,
          "--post-accent": accent,
          "--note-tilt": stackTilt,
        } as CSSProperties
      }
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