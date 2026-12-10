import type { ComponentLibraryHub } from "./component-library-nav";

/** Maps Loopo / SWDS slugs → Ingot gallery hub. */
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

export const SWDS_SLUG_HUB: Record<string, ComponentLibraryHub> = {
  "delta-chip": "buttons-badges",
  "kpi-card": "kpi-cards",
  "capsule-bars": "charts",
  "line-highlight": "charts",
  "event-volume-card": "cards",
};

export function ingotEntryHub(slug: string): ComponentLibraryHub {
  return INGOT_SLUG_HUB[slug] ?? "all";
}

export function swdsEntryHub(slug: string): ComponentLibraryHub {
  return SWDS_SLUG_HUB[slug] ?? "cards";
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