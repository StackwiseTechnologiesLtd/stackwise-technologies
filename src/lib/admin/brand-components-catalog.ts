export type BrandComponentCategory =
  | "all"
  | "cards"
  | "kpis"
  | "tables"
  | "actions"
  | "forms"
  | "status"
  | "marc";

export type BrandComponentEntry = {
  id: string;
  title: string;
  description: string;
  category: Exclude<BrandComponentCategory, "all">;
  source: string;
};

export const BRAND_COMPONENT_CATEGORIES: { id: BrandComponentCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "cards", label: "Cards" },
  { id: "kpis", label: "KPIs & charts" },
  { id: "tables", label: "Tables" },
  { id: "actions", label: "Actions" },
  { id: "forms", label: "Forms" },
  { id: "status", label: "Status" },
  { id: "marc", label: "Marc" },
];

export const BRAND_COMPONENT_ENTRIES: BrandComponentEntry[] = [
  {
    id: "kpi-grid",
    title: "KPI cards",
    description: "Overview-style metric tiles with label, value, and supporting hint.",
    category: "kpis",
    source: "AgencyOverviewDashboard.tsx · KpiCard",
  },
  {
    id: "metric-delta",
    title: "Metric with delta",
    description: "Single KPI, period comparison pill, and inline bar sparkline.",
    category: "kpis",
    source: "Inspired by dashboard chart kits — use accent bars only",
  },
  {
    id: "panel-section",
    title: "Panel + header",
    description: "Section card with ADMIN_PANEL_HEADER and inset body block.",
    category: "cards",
    source: "@/lib/ui/admin · ADMIN_PANEL*",
  },
  {
    id: "system-status",
    title: "System status",
    description: "Title row, health pill, and compact definition list.",
    category: "status",
    source: "AgencyOverviewDashboard · integration rows",
  },
  {
    id: "description-table",
    title: "Description table",
    description: "Two-column field table for record detail drawers.",
    category: "tables",
    source: "ADMIN_TABLE_WRAP + ADMIN_TABLE_HEAD",
  },
  {
    id: "data-table",
    title: "Scrollable data table",
    description: "Dense rows, sticky header, hover state, status pills in cells.",
    category: "tables",
    source: "AdminDataTable / InvoicesWorkspace",
  },
  {
    id: "status-pills",
    title: "Status pills",
    description: "Scan-friendly labels for connection, urgency, and workflow state.",
    category: "status",
    source: "Shared pattern across CRM, growth, payments",
  },
  {
    id: "actions",
    title: "Button group",
    description: "Primary, secondary, and ghost actions from admin button tokens.",
    category: "actions",
    source: "@/lib/ui/admin · ADMIN_BTN_*",
  },
  {
    id: "form-fields",
    title: "Inputs & selects",
    description: "ADMIN_INPUT with StackwiseSelect for searchable dropdowns.",
    category: "forms",
    source: "@/components/stackwise · STACKWISE_UI.md",
  },
  {
    id: "empty-state",
    title: "Empty state",
    description: "Dashed border panel, short copy, single secondary action.",
    category: "cards",
    source: "AdminMarcConversations / list fallbacks",
  },
  {
    id: "pagination",
    title: "Panel pagination",
    description: "« numbered pages » with range label — no single-step chevrons.",
    category: "actions",
    source: "AdminPanelPagination · ADMIN_UI_STYLE_GUIDE",
  },
  {
    id: "attention-row",
    title: "Attention list",
    description: "Overview needs-attention rows with dot, copy, and urgency pill.",
    category: "cards",
    source: "lib/admin/agency-attention.ts",
  },
  {
    id: "marc-surfaces",
    title: "Marc agent surfaces",
    description: "Dark thread cards and user bubbles — separate from admin tokens.",
    category: "marc",
    source: "AdminHome.tsx · drawer & previous chats",
  },
  {
    id: "toast",
    title: "Toast",
    description: "Success, error, and info variants from ToastProvider.",
    category: "status",
    source: "@/components/ToastProvider",
  },
];