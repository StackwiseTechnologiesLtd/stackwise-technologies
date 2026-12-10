export type SwdsComponentCategory = "all" | "charts" | "dashboard-blocks" | "primitives";

export type SwdsComponentEntry = {
  slug: string;
  title: string;
  description: string;
  category: Exclude<SwdsComponentCategory, "all">;
  system: string;
};

export const SWDS_COMPONENT_CATEGORIES: { id: SwdsComponentCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "primitives", label: "Primitives" },
  { id: "charts", label: "Charts" },
  { id: "dashboard-blocks", label: "Dashboard blocks" },
];

export const SWDS_COMPONENT_ENTRIES: SwdsComponentEntry[] = [
  {
    slug: "delta-chip",
    title: "Delta chip",
    description: "Soft trend pill with filled triangle — positive green, negative red.",
    category: "primitives",
    system: "stackwise",
  },
  {
    slug: "kpi-card",
    title: "KPI card",
    description: "Metric card with icon, value, delta, and inset area sparkline.",
    category: "dashboard-blocks",
    system: "stackwise",
  },
  {
    slug: "capsule-bars",
    title: "Capsule bars",
    description: "Monthly capsules in pale tracks; focused period saturated, others tinted + hatched.",
    category: "charts",
    system: "stackwise",
  },
  {
    slug: "line-highlight",
    title: "Line highlight",
    description: "Dense trend, comparison dash, highlight band, and annotation chip.",
    category: "charts",
    system: "stackwise",
  },
  {
    slug: "event-volume-card",
    title: "Event volume",
    description: "Auton-style audit volume — KPI header and weekly capsule bars on a card.",
    category: "dashboard-blocks",
    system: "auton",
  },
];

export function swdsComponentCount(category: SwdsComponentCategory): number {
  if (category === "all") return SWDS_COMPONENT_ENTRIES.length;
  return SWDS_COMPONENT_ENTRIES.filter((e) => e.category === category).length;
}