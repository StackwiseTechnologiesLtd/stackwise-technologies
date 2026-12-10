"use client";

import { useState } from "react";
import { Bar, ChartDefs, TipCard, useChartIds } from "./chart-kit";
import { barColumnWidth, clampIndex } from "./chart-layout";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DEFAULT = [42, 55, 48, 63, 58, 71, 66, 79, 74, 88, 82, 94];

export interface CapsuleBarsProps {
  data?: number[];
  labels?: string[];
  color?: string;
  title?: string;
  unit?: string;
  compact?: boolean;
}

export function CapsuleBars({
  data = DEFAULT,
  labels = MONTHS,
  color = "#fd4b23",
  title = "Revenue",
  unit = "k",
  compact = false,
}: CapsuleBarsProps) {
  const ids = useChartIds();
  const [focus, setFocus] = useState(() => Math.max(0, data.length - 1));

  const W = compact ? 400 : 560;
  const H = compact ? 120 : 200;
  const gap = compact ? 8 : 14;
  const w = barColumnWidth(W, data.length, gap);
  const max = Math.max(...data, 1) * 1.08;
  const safeFocus = clampIndex(focus, data.length);

  return (
    <div className="relative w-full">
      <TipCard
        className="absolute left-0 top-0 z-10"
        title={`${labels[safeFocus] ?? ""} 2026`}
        rows={[{ label: title, value: "$" + data[safeFocus] + unit, color }]}
      />
      <svg
        viewBox={`0 0 ${W} ${H + 20}`}
        className={compact ? "mt-11 w-full" : "mt-14 w-full"}
        role="img"
        aria-label={`${title} by month`}
      >
        <ChartDefs ids={ids} colors={{ a: color }} />
        {data.map((v, i) => {
          const x = i * (w + gap);
          const h = (v / max) * H;
          const on = i === safeFocus;
          return (
            <g
              key={i}
              onMouseEnter={() => setFocus(i)}
              onFocus={() => setFocus(i)}
              className="cursor-pointer"
            >
              <rect x={x} y={0} width={w} height={H} rx={w / 2} style={{ fill: "var(--fu-track-soft)" }} />
              <Bar x={x} y={H - h} w={w} h={h} r={w / 2} color={color} ids={ids} gradKey="a" tint={!on} hatch={!on} />
              <text
                x={x + w / 2}
                y={H + 14}
                textAnchor="middle"
                fontSize={compact ? 9 : 11}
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
  );
}