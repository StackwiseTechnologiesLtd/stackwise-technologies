"use client";

import { useDismissable } from "@/components/stackwise/use-dismissable";
import { useId, useMemo, useRef, useState } from "react";

import "./alerts-by-day-card.css";

export type AlertsByDayPoint = {
  id: string;
  label: string;
  routine: number;
  escalated: number;
  showAxisLabel?: boolean;
  tooltipTitle?: string;
  tooltipDetail?: string;
};

export type AlertsRange = "day" | "week";

export type AlertsByDayMenuItem = {
  id: string;
  label: string;
};

/** Reference mock: dotted line at 50 with pill `avg 50 / day` (day range only). */
const DAILY_AVG_ON_SCALE = 50;
const DAILY_AVG_LABEL = "avg 50 / day";

export type AlertsByDayCardProps = {
  title?: string;
  totalAlerts?: number;
  deltaPercent?: number;
  insight?: string;
  days: AlertsByDayPoint[];
  /** Day view only — show the reference average line (fixed at 50). */
  showDailyAverage?: boolean;
  yMax?: number;
  range?: AlertsRange;
  onRangeChange?: (range: AlertsRange) => void;
  menuItems?: AlertsByDayMenuItem[];
  onMenuAction?: (id: string) => void;
  highlightDayId?: string | null;
  className?: string;
};

const Y_TICKS = [100, 75, 50, 25, 0] as const;
const CHART_VIEW_W = 520;
const CHART_VIEW_H = 218;
const CHART_MARGIN_TOP = 2;
const CHART_BASELINE = CHART_VIEW_H - 14;
const CHART_PLOT_H = CHART_BASELINE - CHART_MARGIN_TOP;
const CHART_BAR_GAP = 6;
const BAR_TOP_RADIUS = 4;
const MIN_ESCALATED_PX = 4;
/** Same dashed frame for pinned default and hover/focus selection. */
const SELECT_PAD_X = 3;
const SELECT_PAD_TOP = 4;
const SELECT_PAD_BOTTOM = 3;

const DEFAULT_MENU: AlertsByDayMenuItem[] = [
  { id: "export", label: "Export CSV" },
  { id: "alert-rules", label: "Alert rules" },
];

type BarGeom = {
  x: number;
  width: number;
  routineH: number;
  escalatedH: number;
  day: AlertsByDayPoint;
  total: number;
};

function chartBarGeometry(days: AlertsByDayPoint[], yMax: number): BarGeom[] {
  const n = days.length;
  if (n === 0) return [];
  const barWidth = (CHART_VIEW_W - CHART_BAR_GAP * (n - 1)) / n;
  return days.map((day) => {
    const total = day.routine + day.escalated;
    const totalH = Math.min(1, total / yMax) * CHART_PLOT_H;
    let escalatedH = total > 0 ? (day.escalated / total) * totalH : 0;
    if (day.escalated > 0 && escalatedH > 0) {
      escalatedH = Math.max(MIN_ESCALATED_PX, escalatedH);
    }
    const routineH = Math.max(0, totalH - escalatedH);
    return {
      x: 0,
      width: barWidth,
      routineH,
      escalatedH,
      day,
      total,
    };
  }).map((bar, i) => ({
    ...bar,
    x: i * (barWidth + CHART_BAR_GAP),
  }));
}

function pointTooltipTitle(day: AlertsByDayPoint, total: number): string {
  return day.tooltipTitle ?? `${day.label} · ${total} alerts`;
}

function pointTooltipDetail(day: AlertsByDayPoint): string {
  if (day.tooltipDetail) return day.tooltipDetail;
  if (day.escalated > 0) {
    return `Mixed day · ${day.escalated} escalated`;
  }
  return "Routine only";
}

function selectionFrame(bar: BarGeom): { x: number; y: number; width: number; height: number } {
  const stackH = bar.routineH + bar.escalatedH;
  const stackTop = CHART_BASELINE - stackH;
  return {
    x: bar.x - SELECT_PAD_X,
    y: stackTop - SELECT_PAD_TOP,
    width: bar.width + SELECT_PAD_X * 2,
    height: stackH + SELECT_PAD_TOP + SELECT_PAD_BOTTOM,
  };
}

/** Plot-area Y as % of full SVG viewBox (for HTML overlays). */
function plotYPercent(svgY: number): number {
  return (svgY / CHART_VIEW_H) * 100;
}

export function AlertsByDayCard({
  title = "Alerts by day",
  totalAlerts = 1486,
  deltaPercent = 8,
  insight = "Weekends run 37% above Mon–Thu",
  days,
  showDailyAverage = true,
  yMax = 100,
  range: rangeProp = "day",
  onRangeChange,
  menuItems = DEFAULT_MENU,
  onMenuAction,
  highlightDayId = "fri-27",
  className = "",
}: AlertsByDayCardProps) {
  const [rangeState, setRangeState] = useState<AlertsRange>(rangeProp);
  const range = onRangeChange ? rangeProp : rangeState;
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useDismissable(menuOpen, () => setMenuOpen(false), menuRef);

  function setRange(next: AlertsRange) {
    if (!onRangeChange) setRangeState(next);
    onRangeChange?.(next);
  }

  const effectiveHighlight =
    highlightDayId && days.some((d) => d.id === highlightDayId) ? highlightDayId : null;

  return (
    <article
      className={`sw-abd-card rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),var(--admin-panel-inset)] sm:p-6 ${className}`}
    >
      <div className="sw-abd-top">
        <h2 className="sw-abd-title">{title}</h2>
        <div className="sw-abd-header-right">
          <div className="sw-abd-legend" aria-hidden>
            <span className="sw-abd-legend-item">
              <span className="sw-abd-legend-dot" data-kind="routine" />
              Routine
            </span>
            <span className="sw-abd-legend-item">
              <span className="sw-abd-legend-dot" data-kind="escalated" />
              Escalated
            </span>
          </div>
          <div className="sw-abd-segment" role="group" aria-label="Chart range">
            <button
              type="button"
              className="sw-abd-segment-btn"
              data-active={range === "day"}
              onClick={() => setRange("day")}
            >
              Day
            </button>
            <button
              type="button"
              className="sw-abd-segment-btn"
              data-active={range === "week"}
              onClick={() => setRange("week")}
            >
              Week
            </button>
          </div>
          <div className="sw-abd-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="sw-abd-menu-btn"
              aria-label={`${title} options`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-controls={menuOpen ? menuId : undefined}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <KebabIcon />
            </button>
            {menuOpen ? (
              <div id={menuId} className="sw-abd-menu-panel" role="menu">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    className="sw-abd-menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onMenuAction?.(item.id);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="sw-abd-stat-main">
          <span className="sw-abd-total">{totalAlerts.toLocaleString()}</span>
          <span className="sw-abd-total-label">alerts</span>
          <span className="sw-abd-delta">+{Math.abs(deltaPercent)}%</span>
        </div>
        <p className="sw-abd-insight">
          <span className="sw-abd-insight-dot" aria-hidden />
          {insight}
        </p>
      </div>

      <AlertsByDayChart
        key={`${range}-${days.map((d) => d.id).join("|")}`}
        days={days}
        range={range}
        showDailyAverage={showDailyAverage}
        yMax={yMax}
        highlightDayId={effectiveHighlight}
      />
    </article>
  );
}

function AlertsByDayChart({
  days,
  range,
  showDailyAverage,
  yMax,
  highlightDayId,
}: {
  days: AlertsByDayPoint[];
  range: AlertsRange;
  showDailyAverage: boolean;
  yMax: number;
  highlightDayId: string | null;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const pinIndex = useMemo(() => {
    if (!highlightDayId) return null;
    const i = days.findIndex((d) => d.id === highlightDayId);
    return i >= 0 ? i : null;
  }, [days, highlightDayId]);
  const interactionIndex = hovered ?? focusIndex;
  const activeIndex = interactionIndex ?? pinIndex;
  const bars = useMemo(() => chartBarGeometry(days, yMax), [days, yMax]);
  const activeBar = activeIndex !== null ? bars[activeIndex] : null;

  const showAvg = range === "day" && showDailyAverage;
  const avgY = CHART_BASELINE - (DAILY_AVG_ON_SCALE / yMax) * CHART_PLOT_H;
  const avgTopPct = plotYPercent(avgY);

  const tipStyle = useMemo(() => {
    if (activeIndex === null || !activeBar) return undefined;
    const barTop = CHART_BASELINE - activeBar.routineH - activeBar.escalatedH;
    const centerX = ((activeIndex + 0.5) / days.length) * 100;
    const topPct = plotYPercent(barTop);
    return {
      left: `${centerX}%`,
      top: `${topPct}%`,
    } as const;
  }, [activeIndex, activeBar, days.length]);

  return (
    <div className="sw-abd-chart-block">
      <div className="sw-abd-chart-grid">
        <div className="sw-abd-y-axis" aria-hidden>
          {Y_TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <div className="sw-abd-chart-inner" onMouseLeave={() => setHovered(null)}>
          {activeBar && activeIndex !== null && tipStyle ? (
            <div className="sw-abd-chart-tip" style={tipStyle}>
              <p className="sw-abd-chart-tip-title">
                <span className="sw-abd-chart-tip-dot" aria-hidden />
                {pointTooltipTitle(activeBar.day, activeBar.total)}
              </p>
              <p className="sw-abd-chart-tip-detail">{pointTooltipDetail(activeBar.day)}</p>
            </div>
          ) : null}

          <div
            className="sw-abd-chart-plot"
            style={{ aspectRatio: `${CHART_VIEW_W} / ${CHART_VIEW_H}` }}
          >
            {showAvg ? (
              <div
                className="sw-abd-avg-guide"
                style={{ top: `${avgTopPct}%` }}
                aria-hidden
              >
                <span className="sw-abd-avg-pill">{DAILY_AVG_LABEL}</span>
              </div>
            ) : null}

            <svg
              className="sw-abd-chart-svg"
              viewBox={`0 0 ${CHART_VIEW_W} ${CHART_VIEW_H}`}
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label={`Alerts by day, ${days.length} buckets`}
            >
              {Y_TICKS.filter((t) => t > 0 && t < yMax).map((tick) => {
                const y = CHART_BASELINE - (tick / yMax) * CHART_PLOT_H;
                return (
                  <line
                    key={tick}
                    x1={0}
                    y1={y}
                    x2={CHART_VIEW_W}
                    y2={y}
                    className="sw-abd-chart-grid-line"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
              <line
                x1={0}
                y1={CHART_BASELINE}
                x2={CHART_VIEW_W}
                y2={CHART_BASELINE}
                className="sw-abd-chart-baseline"
                vectorEffect="non-scaling-stroke"
              />
              {bars.map((bar, i) => {
                const active = activeIndex === i;
                const dim = interactionIndex !== null && activeIndex !== null && !active;
                const opacity = dim ? 0.4 : 1;
                const stackH = bar.routineH + bar.escalatedH;
                const routineY = CHART_BASELINE - bar.routineH;
                const escalatedY = CHART_BASELINE - stackH;
                const label = pointTooltipTitle(bar.day, bar.total);
                return (
                  <g
                    key={bar.day.id}
                    className={active ? "sw-abd-chart-bar-active" : undefined}
                    opacity={opacity}
                  >
                    <rect
                      x={bar.x - SELECT_PAD_X}
                      y={CHART_MARGIN_TOP}
                      width={bar.width + SELECT_PAD_X * 2}
                      height={CHART_PLOT_H}
                      className="sw-abd-chart-hit"
                      tabIndex={0}
                      role="graphics-symbol"
                      aria-label={label}
                      onMouseEnter={() => setHovered(i)}
                      onFocus={() => setFocusIndex(i)}
                      onBlur={() => setFocusIndex(null)}
                    >
                      <title>{label}</title>
                    </rect>
                    {bar.routineH > 0 ? (
                      <rect
                        x={bar.x}
                        y={routineY}
                        width={bar.width}
                        height={bar.routineH}
                        className="sw-abd-chart-routine"
                        rx={bar.escalatedH > 0 ? 0 : BAR_TOP_RADIUS}
                      />
                    ) : null}
                    {bar.escalatedH > 0 ? (
                      <rect
                        x={bar.x}
                        y={escalatedY}
                        width={bar.width}
                        height={bar.escalatedH}
                        className="sw-abd-chart-escalated"
                        rx={BAR_TOP_RADIUS}
                      />
                    ) : null}
                  </g>
                );
              })}
              {activeBar && activeBar.routineH + activeBar.escalatedH > 0 ? (
                <SelectionFrame bar={activeBar} />
              ) : null}
            </svg>
          </div>

          <div className="sw-abd-chart-x-track" aria-hidden>
            {days.map((day, i) =>
              day.showAxisLabel ? (
                <span
                  key={day.id}
                  className="sw-abd-chart-x-label"
                  data-active={activeIndex === i}
                  style={{ left: `${((i + 0.5) / days.length) * 100}%` }}
                >
                  {day.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectionFrame({ bar }: { bar: BarGeom }) {
  const frame = selectionFrame(bar);
  return (
    <rect
      x={frame.x}
      y={frame.y}
      width={frame.width}
      height={frame.height}
      className="sw-abd-chart-select"
      rx={5}
      vectorEffect="non-scaling-stroke"
    />
  );
}

function KebabIcon() {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} fill="currentColor" aria-hidden>
      <circle cx="8" cy="3.25" r="1.1" />
      <circle cx="8" cy="8" r="1.1" />
      <circle cx="8" cy="12.75" r="1.1" />
    </svg>
  );
}