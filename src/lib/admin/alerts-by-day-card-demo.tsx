"use client";

import { AlertsByDayCard, type AlertsRange } from "@/components/stackwise/AlertsByDayCard";
import { alertsByDayDemoSeries, alertsByDayWeekSeries } from "@/lib/admin/alerts-by-day-demo-data";
import { useToast } from "@/components/ToastProvider";
import { useState } from "react";

export function AlertsByDayCardDemo() {
  const toast = useToast();
  const [range, setRange] = useState<AlertsRange>("day");
  const days = range === "week" ? alertsByDayWeekSeries() : alertsByDayDemoSeries();
  const yMax = range === "week" ? 500 : 100;
  const avg = range === "week" ? 320 : 50;

  return (
    <AlertsByDayCard
      className="mx-auto max-w-2xl shadow-none"
      days={days}
      yMax={yMax}
      avgPerDay={avg}
      range={range}
      onRangeChange={setRange}
      onMenuAction={(id) => toast.toast(`Menu: ${id} — demo only`)}
    />
  );
}