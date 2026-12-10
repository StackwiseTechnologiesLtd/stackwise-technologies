"use client";

import { useMemo, useState } from "react";
import { ChartDefs, GridLines, TipCard, mix, seededSeries, soft, useChartIds } from "./chart-kit";
import { clampIndex, valueScale } from "./chart-layout";

export interface LineHighlightProps {
  data?: number[];
  compare?: number[];
  color?: string;
  title?: string;
  event?: number;
  eventLabel?: string;
  compact?: boolean;
}

export function LineHighlight({
  data,
  compare,
  color = "#fd4b23",
  title = "Active users",
  event = 33,
  eventLabel = "Launch week +1,015",
  compact = false,
}: LineHighlightProps) {
  const ids = useChartIds();
  const series = useMemo(() => data ?? seededSeries(7, 52, 4200, 120, 900), [data]);
  const prev = useMemo(() => compare ?? seededSeries(19, 52, 3900, 70, 700), [compare]);
  const [hover, setHover] = useState<number | null>(null);
  const W = compact ? 400 : 560;
  const H = compact ? 120 : 200;
  const all = [...series, ...prev];
  const min = Math.min(...all) * 0.9;
  const max = Math.max(...all) * 1.08;
  const x = (i: number) => (i / Math.max(series.length - 1, 1)) * W;
  const y = (v: number) => valueScale(v, min, max, H);
  const path = (s: number[]) => s.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
  const area = path(series) + ` L${W} ${H} L0 ${H} Z`;
  const eventIndex = clampIndex(event, series.length);
  const ev = hover ?? eventIndex;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H + 20}`}
        className="w-full overflow-visible"
        role="img"
        aria-label={`${title} over 52 weeks`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left) / r.width) * (series.length - 1));
          setHover(clampIndex(i, series.length));
        }}
      >
        <ChartDefs ids={ids} colors={{ a: color }} />
        <GridLines width={W} height={H} rows={compact ? 3 : 4} />
        <path d={area} fill={"url(#" + ids.area("a") + ")"} />
        <path
          d={path(prev)}
          fill="none"
          style={{ stroke: soft(color, 0.55) }}
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        <path
          d={path(series)}
          fill="none"
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 2px 3px " + mix(color, 0.5) + "66)" }}
        />
        <rect x={x(ev) - 10} y={y(series[ev]!)} width={20} height={H - y(series[ev]!)} fill={color} opacity="0.07" rx="4" />
        <line x1={x(ev)} x2={x(ev)} y1={y(series[ev]!)} y2={H} stroke={color} strokeDasharray="2 3" />
        <line x1={x(ev) - 6} x2={x(ev) + 6} y1={H} y2={H} stroke={color} strokeWidth="2" strokeLinecap="round" />
        <circle cx={x(ev)} cy={y(series[ev]!)} r="4.5" fill="#fff" stroke={color} strokeWidth="2" />
        {["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m, i) => (
          <text key={m} x={(i / 6) * W + 4} y={H + 14} fontSize={compact ? 9 : 11} style={{ fill: "var(--fu-axis)" }}>
            {m}
          </text>
        ))}
      </svg>
      {hover === null ? (
        <div
          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-full bg-fu-ink font-medium text-fu-surface ${
            compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
          }`}
          style={{
            left: (x(eventIndex) / W) * 100 + "%",
            top: (y(series[eventIndex]!) / (H + 20)) * 100 - (compact ? 2 : 3) + "%",
          }}
        >
          {eventLabel}
        </div>
      ) : (
        <TipCard
          className="absolute left-0 top-0 z-10"
          title={"Week " + (hover + 1)}
          rows={[
            { label: "This year", value: series[hover]!.toLocaleString(), color },
            { label: "Last year", value: prev[hover]!.toLocaleString(), color: soft(color, 0.55) },
          ]}
        />
      )}
    </div>
  );
}