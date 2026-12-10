"use client";

import { useMemo, useState } from "react";
import { Bar, ChartDefs, GridLines, TipCard, seededSeries, useChartIds } from "./chart-kit";
import { DeltaChip } from "./delta-chip";

/** Auton-style audit event volume — KPI header + capsule bars on a card. */
export interface EventVolumeCardProps {
  title?: string;
  value?: string;
  delta?: number;
  data?: number[];
  labels?: string[];
  color?: string;
}

const DEFAULT_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function EventVolumeCard({
  title = "Event volume",
  value = "12.4k",
  delta = 8.4,
  data,
  labels = DEFAULT_LABELS,
  color = "#2563eb",
}: EventVolumeCardProps) {
  const ids = useChartIds();
  const series = useMemo(
    () => data ?? seededSeries(40625, labels.length, 820, 12, 140),
    [data, labels.length],
  );
  const [focus, setFocus] = useState(series.length - 1);
  const W = 480;
  const H = 140;
  const gap = 10;
  const w = (W - gap * (series.length - 1)) / series.length;
  const max = Math.max(...series) * 1.12;

  return (
    <div className="flex w-full max-w-lg flex-col gap-4 rounded-fu-lg border border-fu-line bg-fu-surface p-4 shadow-fu-card">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-medium text-fu-muted">{title}</p>
          <p className="mt-1 text-2xl font-medium tracking-[-0.02em] tabular-nums text-fu-ink">{value}</p>
        </div>
        <DeltaChip value={delta} />
      </div>
      <div className="relative rounded-fu-sm bg-fu-inset p-3 shadow-[0_0_1px_rgb(0_0_0/0.2)]">
        <TipCard
          className="absolute left-3 top-2 z-10"
          title={labels[focus] ?? ""}
          rows={[{ label: "Events", value: series[focus]!.toLocaleString(), color }]}
        />
        <svg
          viewBox={`0 0 ${W} ${H + 20}`}
          className="mt-14 w-full overflow-visible"
          role="img"
          aria-label={title}
        >
          <ChartDefs ids={ids} colors={{ a: color }} />
          <GridLines width={W} height={H} rows={3} />
          {series.map((v, i) => {
            const x = i * (w + gap);
            const h = (v / max) * H;
            const on = i === focus;
            return (
              <g key={i} onMouseEnter={() => setFocus(i)} className="cursor-pointer">
                <rect x={x} y={0} width={w} height={H} rx={w / 2} style={{ fill: "var(--fu-track-soft)" }} />
                <Bar x={x} y={H - h} w={w} h={h} r={w / 2} color={color} ids={ids} gradKey="a" tint={!on} hatch={!on} />
                <text
                  x={x + w / 2}
                  y={H + 14}
                  textAnchor="middle"
                  fontSize="10"
                  style={{ fill: on ? "var(--fu-ink)" : "var(--fu-axis)" }}
                  fontWeight={on ? 500 : 400}
                >
                  {labels[i]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}