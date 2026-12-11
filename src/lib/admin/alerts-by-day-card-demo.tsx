"use client";

import { AlertsByDayCard, type AlertsRange } from "@/components/stackwise/AlertsByDayCard";
import { alertsByDayDemoSeries, alertsByDayWeekSeries } from "@/lib/admin/alerts-by-day-demo-data";
import { useToast } from "@/components/ToastProvider";
import { useState } from "react";

export function AlertsByDayCardDemo() {
  const toast = useToast();
  const [range, setRange] = useState<AlertsRange>("day");
  const days = range === "week" ? alertsByDayWeekSeries() : alertsByDayDemoSeries();

  return (
    <AlertsByDayCard
      className="mx-auto max-w-2xl shadow-none"
      days={days}
      avgPerDay={range === "day" ? 50 : null}
      highlightDayId={range === "week" ? "w5" : "fri-27"}
      range={range}
      onRangeChange={setRange}
      onMenuAction={(id) => toast.toast(`Menu: ${id} — demo only`)}
    />
  );
}