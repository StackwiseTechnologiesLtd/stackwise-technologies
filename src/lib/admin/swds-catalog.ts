import type { ComponentLibraryHub } from "./component-library-nav";

export type SwdsComponentEntry = {
  slug: string;
  title: string;
  description: string;
  hub: ComponentLibraryHub;
  system: string;
};

export const SWDS_COMPONENT_ENTRIES: SwdsComponentEntry[] = [
  {
    slug: "delta-chip",
    title: "Delta chip",
    description: "Soft trend pill with filled triangle — positive green, negative red.",
    hub: "buttons-badges",
    system: "stackwise",
  },
  {
    slug: "kpi-card",
    title: "KPI card",
    description: "Metric card with icon, value, delta, and inset area sparkline.",
    hub: "kpi-cards",
    system: "stackwise",
  },
  {
    slug: "capsule-bars",
    title: "Capsule bars",
    description: "Monthly capsules in pale tracks; focused period saturated, others tinted + hatched.",
    hub: "charts",
    system: "stackwise",
  },
  {
    slug: "line-highlight",
    title: "Line highlight",
    description: "Dense trend, comparison dash, highlight band, and annotation chip.",
    hub: "charts",
    system: "stackwise",
  },
  {
    slug: "event-volume-card",
    title: "Event volume",
    description: "Auton-style audit volume — KPI header and stacked weekly capsules (processed / flagged / blocked).",
    hub: "cards",
    system: "auton",
  },
];

export function swdsComponentCount(hub: ComponentLibraryHub): number {
  if (hub === "all") return SWDS_COMPONENT_ENTRIES.length;
  if (hub === "design-systems" || hub === "templates") return 0;
  return SWDS_COMPONENT_ENTRIES.filter((e) => e.hub === hub).length;
}