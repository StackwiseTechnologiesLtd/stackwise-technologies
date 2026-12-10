"use client";

import { useMemo } from "react";
import { seededSeries } from "./chart-kit";
import { DeltaChip } from "./delta-chip";
import { VolumeBars, type VolumeBarSeries } from "./volume-bars";

export interface EventVolumeCardProps {
  title?: string;
  value?: string;
  delta?: number;
  labels?: string[];
  series?: VolumeBarSeries[];
  /** Tighter layout for gallery tiles (~224px tall stage). */
  compact?: boolean;
}

const DEFAULT_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function buildDefaultSeries(dayCount: number): VolumeBarSeries[] {
  const seed = (offset: number) => seededSeries(40625 + offset, dayCount, 180, 4 + offset, 55);
  return [
    { label: "Processed", color: "#2563eb", values: seed(1) },
    { label: "Flagged", color: "#d97706", values: seed(2) },
    { label: "Blocked", color: "#e5484d", values: seed(3) },
  ];
}

function formatTotal(series: VolumeBarSeries[]): string {
  const n = series.reduce((sum, s) => sum + s.values.reduce((a, b) => a + b, 0), 0);
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(n);
}

export function EventVolumeCard({
  title = "Event volume",
  value,
  delta = 8.4,
  labels = DEFAULT_LABELS,
  series: seriesProp,
  compact = false,
}: EventVolumeCardProps) {
  const series = useMemo(
    () => seriesProp ?? buildDefaultSeries(labels.length),
    [seriesProp, labels.length],
  );
  const displayValue = value ?? formatTotal(series);

  return (
    <div
      className={
        compact
          ? "flex w-full flex-col gap-2"
          : "flex w-full max-w-md flex-col gap-3 rounded-fu-lg border border-fu-line bg-fu-surface p-3 shadow-fu-card sm:p-4"
      }
    >
      <div className="flex items-end justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className={`font-medium text-fu-muted ${compact ? "text-[11px]" : "text-[13px]"}`}>{title}</p>
          <p
            className={`font-medium tracking-[-0.02em] tabular-nums text-fu-ink ${
              compact ? "text-lg" : "text-2xl"
            }`}
          >
            {displayValue}
          </p>
        </div>
        <DeltaChip value={delta} />
      </div>
      <div className={compact ? "" : "rounded-fu-sm bg-fu-inset p-2 shadow-[0_0_1px_rgb(0_0_0/0.2)] sm:p-3"}>
        <VolumeBars
          labels={labels}
          series={series}
          height={compact ? 100 : 132}
          width={compact ? 360 : 400}
          gap={compact ? 6 : 8}
          tooltipTitle={(i) => `${labels[i] ?? ""} · events`}
        />
      </div>
    </div>
  );
}