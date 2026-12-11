"use client";

import { useDismissable } from "@/components/stackwise/use-dismissable";
import { useId, useMemo, useRef, useState } from "react";

import "./alerts-by-day-card.css";

export type AlertsByDayPoint = {
  id: string;
  label: string;
  routine: number;
  escalated: number;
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
  /** Reference line height on 0–`yMax` scale */
  avgPerDay?: number;
  yMax?: number;
  range?: AlertsRange;
  onRangeChange?: (range: AlertsRange) => void;
  menuItems?: AlertsByDayMenuItem[];
  onMenuAction?: (id: string) => void;
  className?: string;
};

const Y_TICKS = [100, 75, 50, 25, 0] as const;
const CHART_VIEW_W = 520;
const CHART_VIEW_H = 128;
const CHART_MARGIN_TOP = 10;
const CHART_BASELINE = CHART_VIEW_H - 8;
const CHART_PLOT_H = CHART_BASELINE - CHART_MARGIN_TOP;
const CHART_BAR_GAP = 3;
const BAR_RADIUS = 4;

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
    const escalatedH = total > 0 ? (day.escalated / total) * totalH : 0;
    const routineH = totalH - escalatedH;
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

      <AlertsByDayChart days={days} avgPerDay={avgPerDay} yMax={yMax} />
    </article>
  );
}

function AlertsByDayChart({
  days,
  avgPerDay,
  yMax,
}: {
  days: AlertsByDayPoint[];
  avgPerDay: number;
  yMax: number;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const activeIndex = hovered ?? focusIndex;
  const bars = useMemo(() => chartBarGeometry(days, yMax), [days, yMax]);
  const activeBar = activeIndex !== null ? bars[activeIndex] : null;
  const avgY = CHART_BASELINE - (avgPerDay / yMax) * CHART_PLOT_H;

  const xLabels = useMemo(() => {
    if (days.length <= 8) return days.map((d) => d.label);
    const picks = new Set<number>([0, days.length - 1]);
    const mids = [0.25, 0.5, 0.75].map((f) => Math.round(f * (days.length - 1)));
    mids.forEach((i) => picks.add(i));
    return Array.from(picks)
      .sort((a, b) => a - b)
      .map((i) => days[i]?.label ?? "");
  }, [days]);

  return (
    <div className="sw-abd-chart-block">
      {activeBar && activeIndex !== null ? (
        <div
          className="sw-abd-chart-tip"
          style={{ left: `${((activeIndex + 0.5) / days.length) * 100}%`, top: "0.25rem" }}
        >
          <p className="sw-abd-chart-tip-title">
            <span className="sw-abd-chart-tip-dot" aria-hidden />
            {pointTooltipTitle(activeBar.day, activeBar.total)}
          </p>
          {activeBar.day.tooltipDetail ? (
            <p className="sw-abd-chart-tip-detail">{activeBar.day.tooltipDetail}</p>
          ) : null}
        </div>
      ) : null}

      <div className="sw-abd-chart-grid">
        <div className="sw-abd-y-axis" aria-hidden>
          {Y_TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <div className="sw-abd-chart-inner">
          <svg
            className="sw-abd-chart-svg"
            viewBox={`0 0 ${CHART_VIEW_W} ${CHART_VIEW_H}`}
            role="img"
            aria-label={`Alerts by day, ${days.length} buckets`}
            onMouseLeave={() => setHovered(null)}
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
            <line x1={0} y1={avgY} x2={CHART_VIEW_W - 54} y2={avgY} className="sw-abd-chart-avg" />
            <g transform={`translate(${CHART_VIEW_W - 52}, ${avgY - 7})`}>
              <rect className="sw-abd-chart-avg-badge" width={50} height={14} rx={3} />
              <text x={25} y={9.5} textAnchor="middle" className="sw-abd-chart-avg-label">
                avg {avgPerDay} / day
              </text>
            </g>
            {bars.map((bar, i) => {
              const active = activeIndex === i;
              const dim = activeIndex !== null && !active;
              const opacity = dim ? 0.35 : 1;
              const routineY = CHART_BASELINE - bar.routineH;
              const escalatedY = CHART_BASELINE - bar.routineH - bar.escalatedH;
              const label = pointTooltipTitle(bar.day, bar.total);
              const pad = 1.5;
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
                  {active ? (
                    <rect
                      x={bar.x - pad}
                      y={CHART_MARGIN_TOP}
                      width={bar.width + pad * 2}
                      height={CHART_PLOT_H}
                      className="sw-abd-chart-select"
                      rx={3}
                    />
                  ) : null}
                  {bar.routineH > 0 ? (
                    <rect
                      x={bar.x}
                      y={routineY}
                      width={bar.width}
                      height={bar.routineH}
                      className="sw-abd-chart-routine"
                      rx={bar.escalatedH > 0 ? 0 : BAR_RADIUS}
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
          <div className="sw-abd-chart-x" aria-hidden>
            {xLabels.map((label) => (
              <span key={label}>{label}</span>
            ))}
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