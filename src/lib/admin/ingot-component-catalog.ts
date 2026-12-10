/** Loopo (MIT) components installed via `npx ingotui add` → `src/components/ingot/`. */
export type IngotComponentCategory =
  | "all"
  | "foundations"
  | "primitives"
  | "overlays"
  | "charts"
  | "dashboard-blocks"
  | "navigation";

export type IngotComponentEntry = {
  slug: string;
  title: string;
  description: string;
  category: Exclude<IngotComponentCategory, "all">;
  tier: "free";
  system: "loopo";
};

export const INGOT_COMPONENT_CATEGORIES: { id: IngotComponentCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "foundations", label: "Foundations" },
  { id: "primitives", label: "Primitives" },
  { id: "overlays", label: "Overlays" },
  { id: "charts", label: "Charts" },
  { id: "dashboard-blocks", label: "Dashboard blocks" },
  { id: "navigation", label: "Navigation" },
];

export const INGOT_COMPONENT_ENTRIES: IngotComponentEntry[] = [
  { slug: "icons", title: "Icons", description: "24px line icons on a keyline grid.", category: "foundations", tier: "free", system: "loopo" },
  { slug: "chart-kit", title: "Chart kit", description: "Bars, grid, tooltip card and seeded data.", category: "foundations", tier: "free", system: "loopo" },
  { slug: "button", title: "Button", description: "Pill button variants and sizes.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "icon-button", title: "Icon button", description: "Square icon button with optional indicator.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "badge", title: "Badge", description: "Status pill tones.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "delta-chip", title: "Delta chip", description: "Trend pill for KPI changes.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "input", title: "Input", description: "Label, hint, error and leading icon.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "search-field", title: "Search field", description: "Top-bar search with shortcut hint.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "select", title: "Select", description: "Base UI select with animated popup.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "segmented-control", title: "Segmented control", description: "Period switcher with sliding thumb.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "tabs", title: "Tabs", description: "Underline tabs with animated indicator.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "switch", title: "Switch", description: "Toggle with spring-like thumb.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "checkbox", title: "Checkbox", description: "Ink fill and check glyph.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "avatar-group", title: "Avatar group", description: "Overlapping initials avatars.", category: "primitives", tier: "free", system: "loopo" },
  { slug: "tooltip", title: "Tooltip", description: "Hover tooltip with scale-in motion.", category: "overlays", tier: "free", system: "loopo" },
  { slug: "dropdown-menu", title: "Dropdown menu", description: "Action menu with shortcuts.", category: "overlays", tier: "free", system: "loopo" },
  { slug: "dialog", title: "Dialog", description: "Modal with backdrop and footer.", category: "overlays", tier: "free", system: "loopo" },
  { slug: "capsule-bars", title: "Capsule bars", description: "Capsules in pale tracks with hatch.", category: "charts", tier: "free", system: "loopo" },
  { slug: "stacked-blocks", title: "Stacked blocks", description: "Stacked parts over time.", category: "charts", tier: "free", system: "loopo" },
  { slug: "line-highlight", title: "Line highlight", description: "52-week trend with comparison.", category: "charts", tier: "free", system: "loopo" },
  { slug: "donut", title: "Donut", description: "Ring chart with legend.", category: "charts", tier: "free", system: "loopo" },
  { slug: "pill-meter", title: "Pill meter", description: "Capacity as gradient pills.", category: "charts", tier: "free", system: "loopo" },
  { slug: "hatch-track-list", title: "Hatch track list", description: "Share rows with hatched tracks.", category: "charts", tier: "free", system: "loopo" },
  { slug: "kpi-card", title: "KPI card", description: "Metric, delta and area sparkline.", category: "dashboard-blocks", tier: "free", system: "loopo" },
  { slug: "ranked-list", title: "Ranked list", description: "Row bars for top entities.", category: "dashboard-blocks", tier: "free", system: "loopo" },
  { slug: "data-table", title: "Data table", description: "Sortable table with bulk bar.", category: "dashboard-blocks", tier: "free", system: "loopo" },
  { slug: "empty-state", title: "Empty state", description: "Icon tile, title and action.", category: "dashboard-blocks", tier: "free", system: "loopo" },
  { slug: "sidebar-nav", title: "Sidebar nav", description: "Grouped sidebar with badges.", category: "navigation", tier: "free", system: "loopo" },
];

export function ingotComponentCount(category: IngotComponentCategory): number {
  if (category === "all") return INGOT_COMPONENT_ENTRIES.length;
  return INGOT_COMPONENT_ENTRIES.filter((entry) => entry.category === category).length;
}