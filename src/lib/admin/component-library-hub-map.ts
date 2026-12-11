import type { ComponentLibraryHub } from "./component-library-nav";

/** Maps Loopo / Stackwise gallery slugs → Ingot hub IA. */
export const INGOT_SLUG_HUB: Record<string, ComponentLibraryHub> = {
  icons: "icons",
  "chart-kit": "charts",
  button: "buttons-badges",
  "icon-button": "buttons-badges",
  badge: "buttons-badges",
  "delta-chip": "buttons-badges",
  "avatar-group": "buttons-badges",
  input: "forms",
  "search-field": "forms",
  select: "forms",
  "segmented-control": "forms",
  tabs: "forms",
  switch: "forms",
  checkbox: "forms",
  tooltip: "popovers",
  "dropdown-menu": "menus",
  dialog: "modals",
  "capsule-bars": "charts",
  "stacked-blocks": "charts",
  "line-highlight": "charts",
  donut: "charts",
  "pill-meter": "charts",
  "hatch-track-list": "charts",
  "kpi-card": "kpi-cards",
  "ranked-list": "cards",
  "data-table": "tables",
  "empty-state": "feedback",
  "sidebar-nav": "navigation",
};

export const STACKWISE_SLUG_HUB: Record<string, ComponentLibraryHub> = {
  "date-picker": "forms",
  "time-picker": "forms",
  "color-picker": "forms",
  "file-picker": "forms",
  select: "forms",
  "multi-select": "forms",
  calendar: "forms",
  "admin-data-table": "tables",
  "admin-panel-pagination": "tables",
  "system-status-card": "cards",
  "metric-kpi-cards": "kpi-cards",
  "condition-status": "forms",
  "execution-status-card": "cards",
  "add-card-modal": "auth-and-payments",
  "sign-in-page": "auth-and-payments",
  "run-credits-card": "kpi-cards",
  "user-profile-menu": "menus",
  "transcript-diff-drawer": "drawers",
  "live-console-drawer": "drawers",
  "repo-scan-drawer": "drawers",
  "live-eval-drawer": "drawers",
  "alerts-by-day-card": "feedback",
};

export function ingotEntryHub(slug: string): ComponentLibraryHub {
  return INGOT_SLUG_HUB[slug] ?? "all";
}

export function stackwiseEntryHub(slug: string): ComponentLibraryHub {
  return STACKWISE_SLUG_HUB[slug] ?? "forms";
}

export function countByHub(
  slugs: string[],
  getHub: (slug: string) => ComponentLibraryHub,
  hub: ComponentLibraryHub,
): number {
  if (hub === "all") return slugs.length;
  if (hub === "design-systems" || hub === "templates") return 0;
  return slugs.filter((slug) => getHub(slug) === hub).length;
}