"use client";

import {
  MetricKpiCard,
  MetricKpiCardGrid,
  type MetricKpiCardProps,
} from "@/components/stackwise/MetricKpiCard";
import { useToast } from "@/components/ToastProvider";

export const METRIC_KPI_DEMO_ITEMS: MetricKpiCardProps[] = [
  {
    label: "Total revenue",
    value: "$48,290",
    progress: 0.32,
    accentColor: "#ef5f52",
    deltaPercent: 18.4,
    icon: "revenue",
  },
  {
    label: "Net cash flow",
    value: "$12,840",
    progress: 0.58,
    accentColor: "#3b82f6",
    deltaPercent: 24.8,
    icon: "wallet",
  },
  {
    label: "Net revenue retention",
    value: "132%",
    progress: 0.18,
    accentColor: "#22c55e",
    deltaPercent: 4.8,
    icon: "retention",
  },
  {
    label: "Active customers",
    value: "2,847",
    progress: 0.24,
    accentColor: "#eab308",
    deltaPercent: 12.6,
    icon: "customers",
  },
];

export function MetricKpiDemoGrid() {
  const toast = useToast();
  return (
    <MetricKpiCardGrid>
      {METRIC_KPI_DEMO_ITEMS.map((item) => (
        <MetricKpiCard
          key={item.label}
          {...item}
          onMenuAction={(id) => toast.success(`${item.label}: ${id}`)}
        />
      ))}
    </MetricKpiCardGrid>
  );
}