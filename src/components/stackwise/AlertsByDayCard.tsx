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

export type AlertsByDayCardProps = {
  title?: string;
  totalAlerts?: number;
  deltaPercent?: number;
  insight?: string;
  days: AlertsByDayPoint[];
  /** Purple avg reference at this value on the 0–100 scale; omit or `null` to hide (e.g. week view). */
  avgPerDay?: number | null;
  yMax?: number;
  range?: AlertsRange;
  onRangeChange?: (range: AlertsRange) => void;
  menuItems?: AlertsByDayMenuItem[];
  onMenuAction?: (id: string) => void;
  /** Pinned highlight when nothing is hovered (demo / default state). */
  highlightDayId?: string | null;
  className?: string;
};

const Y_TICKS = [100, 75, 50, 25, 0] as const;
const CHART_VIEW_W = 520;
const CHART_VIEW_H = 196;
const CHART_MARGIN_TOP = 4;
const CHART_BASELINE = CHART_VIEW_H - 12;
const CHART_PLOT_H = CHART_BASELINE - CHART_MARGIN_TOP;
const CHART_BAR_GAP = 5;
const BAR_RADIUS = 4;
const MIN_ESCALATED_PX = 3;
const AVG_BADGE_W = 64;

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
  return days.map((day, i) => {
    const total = day.routine + day.escalated;
    const totalH = Math.min(1, total / yMax) * CHART_PLOT_H;
    let escalatedH = total > 0 ? (day.escalated / total) * totalH : 0;
    if (day.escalated > 0 && escalatedH > 0) {
      escalatedH = Math.max(MIN_ESCALATED_PX, escalatedH);
    }
    const routineH = Math.max(0, totalH - escalatedH);
    return {
      x: i * (barWidth + CHART_BAR_GAP),
      width: barWidth,
      routineH,
      escalatedH,
      day,
      total,
    };
  });
}

function pointTooltipTitle(day: AlertsByDayPoint, total: number): string {
  return day.tooltipTitle ?? `${day.label} · ${total} alerts`;
}

export function AlertsByDayCard({
  title = "Alerts by day",
  totalAlerts = 1486,
  deltaPercent = 8,
  insight = "Weekends run 37% above Mon–Thu",
  days,
  avgPerDay = 50,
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

  return (
    <article
      className={`sw-abd-card rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),var(--admin-panel-inset)] sm:p-6 ${className}`}
    >
      <header className="sw-abd-header">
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
      </header>

      <div className="sw-abd-stats">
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
        key={days.map((d) => d.id).join("|")}
        days={days}
        avgPerDay={avgPerDay}
        yMax={yMax}
        highlightDayId={highlightDayId}
      />
    </article>
  );
}

function AlertsByDayChart({
  days,
  avgPerDay,
  yMax,
  highlightDayId,
}: {
  days: AlertsByDayPoint[];
  avgPerDay: number | null | undefined;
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
  const showAvg = avgPerDay != null && avgPerDay > 0;
  const avgY = showAvg ? CHART_BASELINE - (avgPerDay / yMax) * CHART_PLOT_H : 0;

  const tipStyle = useMemo(() => {
    if (activeIndex === null || !activeBar) return undefined;
    const barTop = CHART_BASELINE - activeBar.routineH - activeBar.escalatedH;
    const centerX = ((activeIndex + 0.5) / days.length) * 100;
    const topPct = (barTop / CHART_VIEW_H) * 100;
    return {
      left: `calc(${centerX}% + 10px)`,
      top: `${Math.max(4, topPct - 6)}%`,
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
              {activeBar.day.tooltipDetail ? (
                <p className="sw-abd-chart-tip-detail">{activeBar.day.tooltipDetail}</p>
              ) : null}
            </div>
          ) : null}
          <svg
            className="sw-abd-chart-svg"
            viewBox={`0 0 ${CHART_VIEW_W} ${CHART_VIEW_H}`}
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
                />
              );
            })}
            <line
              x1={0}
              y1={CHART_BASELINE}
              x2={CHART_VIEW_W}
              y2={CHART_BASELINE}
              className="sw-abd-chart-baseline"
            />
            {showAvg ? (
              <>
                <line
                  x1={0}
                  y1={avgY}
                  x2={CHART_VIEW_W - AVG_BADGE_W - 4}
                  y2={avgY}
                  className="sw-abd-chart-avg"
                />
                <g transform={`translate(${CHART_VIEW_W - AVG_BADGE_W}, ${avgY - 8})`}>
                  <rect className="sw-abd-chart-avg-badge" width={AVG_BADGE_W} height={16} rx={4} />
                  <text x={AVG_BADGE_W / 2} y={10.5} textAnchor="middle" className="sw-abd-chart-avg-label">
                    {`avg ${avgPerDay} / day`}
                  </text>
                </g>
              </>
            ) : null}
            {bars.map((bar, i) => {
              const active = activeIndex === i;
              const dim = interactionIndex !== null && activeIndex !== null && !active;
              const opacity = dim ? 0.38 : 1;
              const stackH = bar.routineH + bar.escalatedH;
              const routineY = CHART_BASELINE - bar.routineH;
              const escalatedY = CHART_BASELINE - stackH;
              const label = pointTooltipTitle(bar.day, bar.total);
              const pad = 3;
              return (
                <g
                  key={bar.day.id}
                  className={active ? "sw-abd-chart-bar-active" : undefined}
                  opacity={opacity}
                >
                  <rect
                    x={bar.x - pad}
                    y={CHART_MARGIN_TOP}
                    width={bar.width + pad * 2}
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
                  {active && stackH > 0 ? (
                    <rect
                      x={bar.x - pad}
                      y={escalatedY - 3}
                      width={bar.width + pad * 2}
                      height={stackH + 6}
                      className="sw-abd-chart-select"
                      rx={5}
                    />
                  ) : null}
                  {bar.routineH > 0 ? (
                    <rect
                      x={bar.x}
                      y={routineY}
                      width={bar.width}
                      height={bar.routineH}
                      className="sw-abd-chart-routine"
                      rx={BAR_RADIUS}
                    />
                  ) : null}
                  {bar.escalatedH > 0 ? (
                    <rect
                      x={bar.x}
                      y={escalatedY}
                      width={bar.width}
                      height={bar.escalatedH}
                      className="sw-abd-chart-escalated"
                      rx={BAR_RADIUS}
                    />
                  ) : null}
                </g>
              );
            })}
          </svg>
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

function KebabIcon() {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} fill="currentColor" aria-hidden>
      <circle cx="8" cy="3.25" r="1.1" />
      <circle cx="8" cy="8" r="1.1" />
      <circle cx="8" cy="12.75" r="1.1" />
    </svg>
  );
}