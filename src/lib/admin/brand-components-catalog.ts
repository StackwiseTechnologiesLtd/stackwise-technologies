export type BrandComponentCategory =
  | "all"
  | "cards"
  | "kpis"
  | "charts"
  | "tables"
  | "navigation"
  | "headers"
  | "actions"
  | "forms"
  | "status"
  | "modals"
  | "marc";

export type BrandComponentEntry = {
  id: string;
  title: string;
  description: string;
  category: Exclude<BrandComponentCategory, "all">;
  source: string;
  system?: string;
};

export const BRAND_COMPONENT_CATEGORIES: { id: BrandComponentCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "cards", label: "Cards" },
  { id: "kpis", label: "KPIs" },
  { id: "charts", label: "Charts" },
  { id: "tables", label: "Tables" },
  { id: "navigation", label: "Navigation" },
  { id: "headers", label: "Headers" },
  { id: "actions", label: "Actions" },
  { id: "forms", label: "Forms" },
  { id: "status", label: "Status" },
  { id: "modals", label: "Modals" },
  { id: "marc", label: "Marc" },
];

export const BRAND_COMPONENT_ENTRIES: BrandComponentEntry[] = [
  {
    id: "kpi-grid",
    title: "KPI cards",
    description: "Overview metric tiles with label, value, and hint.",
    category: "kpis",
    source: "AgencyOverviewDashboard.tsx",
    system: "Stackwise",
  },
  {
    id: "metric-delta",
    title: "Metric with delta",
    description: "KPI, comparison pill, and bar sparkline.",
    category: "kpis",
    source: "Dashboard kits",
    system: "Stackwise",
  },
  {
    id: "bar-chart-grouped",
    title: "Grouped bar chart",
    description: "Side-by-side bars per period — CSS only, no chart lib.",
    category: "charts",
    source: "Ingot-style event volume",
    system: "Stackwise",
  },
  {
    id: "bar-chart-stacked",
    title: "Stacked bar chart",
    description: "Channel mix per week with accent shades.",
    category: "charts",
    source: "Ingot-style revenue",
    system: "Stackwise",
  },
  {
    id: "line-area-chart",
    title: "Line & area chart",
    description: "SVG trend with filled area under the line.",
    category: "charts",
    source: "Ingot-style audience",
    system: "Stackwise",
  },
  {
    id: "panel-section",
    title: "Panel + header",
    description: "Section card with ADMIN_PANEL_HEADER and inset.",
    category: "cards",
    source: "@/lib/ui/admin",
    system: "Stackwise",
  },
  {
    id: "system-status",
    title: "System status",
    description: "Health pill and compact definition list.",
    category: "status",
    source: "AgencyOverviewDashboard",
    system: "Stackwise",
  },
  {
    id: "attention-row",
    title: "Attention list",
    description: "Needs-attention rows with dot and urgency pill.",
    category: "cards",
    source: "agency-attention.ts",
    system: "Stackwise",
  },
  {
    id: "empty-state",
    title: "Empty state",
    description: "Dashed panel, copy, secondary action.",
    category: "cards",
    source: "List fallbacks",
    system: "Stackwise",
  },
  {
    id: "skeleton-row",
    title: "Skeleton card",
    description: "Pulse placeholders while data loads.",
    category: "cards",
    source: "Loading patterns",
    system: "Stackwise",
  },
  {
    id: "description-table",
    title: "Description table",
    description: "Two-column field / value detail table.",
    category: "tables",
    source: "ADMIN_TABLE_*",
    system: "Stackwise",
  },
  {
    id: "data-table",
    title: "Data table",
    description: "Sticky header, scroll body, row hover.",
    category: "tables",
    source: "AdminDataTable",
    system: "Stackwise",
  },
  {
    id: "status-pills",
    title: "Status pills",
    description: "Connected, urgent, draft, accent variants.",
    category: "status",
    source: "CRM · payments · growth",
    system: "Stackwise",
  },
  {
    id: "toast",
    title: "Toast",
    description: "Success feedback via ToastProvider.",
    category: "status",
    source: "ToastProvider",
    system: "Stackwise",
  },
  {
    id: "page-header",
    title: "Page header",
    description: "Title, description, and primary action row.",
    category: "headers",
    source: "AdminPageHeader",
    system: "Stackwise",
  },
  {
    id: "sub-nav",
    title: "Sub-navigation tabs",
    description: "Area tabs with accent underline.",
    category: "navigation",
    source: "GrowthSubNavBar pattern",
    system: "Stackwise",
  },
  {
    id: "filter-chips",
    title: "Filter chips",
    description: "Rounded category filters for galleries and lists.",
    category: "navigation",
    source: "Brand components",
    system: "Stackwise",
  },
  {
    id: "actions",
    title: "Button group",
    description: "Primary, secondary, ghost tokens.",
    category: "actions",
    source: "ADMIN_BTN_*",
    system: "Stackwise",
  },
  {
    id: "pagination",
    title: "Pagination",
    description: "« numbered pages » and range label.",
    category: "actions",
    source: "AdminPanelPagination",
    system: "Stackwise",
  },
  {
    id: "form-fields",
    title: "Inputs & selects",
    description: "ADMIN_INPUT + StackwiseSelect.",
    category: "forms",
    source: "STACKWISE_UI.md",
    system: "Stackwise",
  },
  {
    id: "dialog-shell",
    title: "Dialog shell",
    description: "Modal overlay and surface panel.",
    category: "modals",
    source: "CRM modals",
    system: "Stackwise",
  },
  {
    id: "marc-surfaces",
    title: "Marc surfaces",
    description: "Thread cards and user bubbles (dark).",
    category: "marc",
    source: "AdminHome.tsx",
    system: "Marc",
  },
];

export function brandComponentCount(category: BrandComponentCategory): number {
  if (category === "all") return BRAND_COMPONENT_ENTRIES.length;
  return BRAND_COMPONENT_ENTRIES.filter((e) => e.category === category).length;
}