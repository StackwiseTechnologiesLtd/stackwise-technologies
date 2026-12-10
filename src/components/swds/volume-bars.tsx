"use client";

import { useMemo, useState } from "react";
import { Bar, ChartDefs, GridLines, TipCard, useChartIds } from "./chart-kit";
import { barColumnWidth, clampIndex } from "./chart-layout";

export type VolumeBarSeries = {
  label: string;
  color: string;
  values: number[];
};

export interface VolumeBarsProps {
  labels: string[];
  series: VolumeBarSeries[];
  /** Inner chart height in viewBox units */
  height?: number;
  width?: number;
  gap?: number;
  className?: string;
  tooltipTitle?: (index: number) => string;
}

export function VolumeBars({
  labels,
  series,
  height = 132,
  width = 400,
  gap = 8,
  className = "",
  tooltipTitle,
}: VolumeBarsProps) {
  const ids = useChartIds();
  const count = labels.length;
  const [focus, setFocus] = useState(() => Math.max(0, count - 1));

  const totals = useMemo(
    () => labels.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0)),
    [labels, series],
  );

  const max = Math.max(...totals, 1) * 1.1;
  const colW = barColumnWidth(width, count, gap);
  const trackRx = Math.min(colW / 2, 8);
  const safeFocus = clampIndex(focus, count);

  const title = tooltipTitle?.(safeFocus) ?? labels[safeFocus] ?? "";

  return (
    <div className={`relative w-full ${className}`}>
      <TipCard
        className="absolute left-0 top-0 z-10"
        title={title}
        rows={series.map((s) => ({
          label: s.label,
          value: (s.values[safeFocus] ?? 0).toLocaleString(),
          color: s.color,
        }))}
      />
      <svg
        viewBox={`0 0 ${width} ${height + 18}`}
        className="mt-12 w-full"
        role="img"
        aria-label="Event volume by period"
      >
        <ChartDefs ids={ids} colors={Object.fromEntries(series.map((s, i) => ["s" + i, s.color]))} />
        <defs>
          {labels.map((_, i) => {
            const x = i * (colW + gap);
            return (
              <clipPath key={i} id={ids.clip(String(i))}>
                <rect x={x} y={0} width={colW} height={height} rx={trackRx} />
              </clipPath>
            );
          })}
        </defs>
        <GridLines width={width} height={height} rows={3} />
        {labels.map((label, i) => {
          const x = i * (colW + gap);
          const on = i === safeFocus;
          let stackY = height;
          return (
            <g
              key={label + i}
              onMouseEnter={() => setFocus(i)}
              onFocus={() => setFocus(i)}
              className="cursor-pointer"
              role="presentation"
            >
              <rect x={x} y={0} width={colW} height={height} rx={trackRx} style={{ fill: "var(--fu-track-soft)" }} />
              <g clipPath={"url(#" + ids.clip(String(i)) + ")"}>
                {series.map((s, si) => {
                  const v = s.values[i] ?? 0;
                  const h = (v / max) * height;
                  stackY -= h;
                  const y = stackY;
                  return (
                    <Bar
                      key={s.label + si}
                      x={x}
                      y={y}
                      w={colW}
                      h={h}
                      r={0}
                      color={s.color}
                      ids={ids}
                      gradKey={"s" + si}
                      tint={!on}
                    />
                  );
                })}
              </g>
              <text
                x={x + colW / 2}
                y={height + 13}
                textAnchor="middle"
                fontSize="10"
                style={{ fill: on ? "var(--fu-ink)" : "var(--fu-axis)" }}
                fontWeight={on ? 500 : 400}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}