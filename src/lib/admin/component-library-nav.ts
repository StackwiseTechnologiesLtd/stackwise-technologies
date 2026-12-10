/**
 * Ingot UI library IA — hub order and reference counts from ingotui.com (Dec 2026).
 * Sidebar shows local (repo) counts; reference counts mirror the public gallery scale.
 */

export type ComponentLibraryHub =
  | "all"
  | "auth-and-payments"
  | "kpi-cards"
  | "tables"
  | "cards"
  | "modals"
  | "drawers"
  | "forms"
  | "navigation"
  | "page-headers"
  | "page-templates"
  | "menus"
  | "popovers"
  | "editors"
  | "feedback"
  | "buttons-badges"
  | "design-systems"
  | "templates"
  | "charts"
  | "icons";

export type ComponentLibraryNavItem = {
  id: ComponentLibraryHub;
  label: string;
  /** Total on ingotui.com */
  referenceCount: number;
  badge?: "new";
};

export const COMPONENT_LIBRARY_REFERENCE_TOTAL = 4128;

/** Hub filters under Components (same order as ingotui.com sidebar). */
export const COMPONENT_LIBRARY_HUBS: ComponentLibraryNavItem[] = [
  { id: "all", label: "All components", referenceCount: COMPONENT_LIBRARY_REFERENCE_TOTAL },
  { id: "auth-and-payments", label: "Auth & payments", referenceCount: 72 },
  { id: "kpi-cards", label: "KPI cards", referenceCount: 196 },
  { id: "tables", label: "Tables", referenceCount: 377 },
  { id: "cards", label: "Cards", referenceCount: 1085 },
  { id: "modals", label: "Modals", referenceCount: 142 },
  { id: "drawers", label: "Drawers", referenceCount: 65 },
  { id: "forms", label: "Forms", referenceCount: 151 },
  { id: "navigation", label: "Navigation", referenceCount: 112 },
  { id: "page-headers", label: "Page headers", referenceCount: 101 },
  { id: "page-templates", label: "Page templates", referenceCount: 188 },
  { id: "menus", label: "Menus", referenceCount: 105 },
  { id: "popovers", label: "Popovers", referenceCount: 106 },
  { id: "editors", label: "Editors", referenceCount: 46 },
  { id: "feedback", label: "Feedback", referenceCount: 51 },
  { id: "buttons-badges", label: "Buttons & badges", referenceCount: 443 },
];

export const COMPONENT_LIBRARY_SECONDARY: ComponentLibraryNavItem[] = [
  { id: "design-systems", label: "Design systems", referenceCount: 11 },
  { id: "templates", label: "Free templates", referenceCount: 17, badge: "new" },
  { id: "charts", label: "Charts", referenceCount: 499 },
  { id: "icons", label: "Icons", referenceCount: 16395 },
];

export const INGOT_DESIGN_SYSTEMS: { slug: string; name: string }[] = [
  { slug: "loopo", name: "Loopo" },
  { slug: "mailpulse", name: "MailPulse" },
  { slug: "auton", name: "Auton" },
  { slug: "axon", name: "Axon" },
  { slug: "veriq", name: "Veriq" },
  { slug: "vantage", name: "Vantage" },
  { slug: "montra", name: "Montra" },
  { slug: "spendix", name: "Spendix" },
  { slug: "abotix", name: "Abotix" },
  { slug: "vigil", name: "Vigil" },
  { slug: "hue", name: "Hue" },
];

export function hubLabel(id: ComponentLibraryHub): string {
  const item =
    COMPONENT_LIBRARY_HUBS.find((h) => h.id === id) ??
    COMPONENT_LIBRARY_SECONDARY.find((h) => h.id === id);
  return item?.label ?? id;
}

export function isComponentHub(id: ComponentLibraryHub): boolean {
  return id !== "design-systems" && id !== "templates";
}

/** Horizontal tabs on ingotui.com /components main area. */
export const COMPONENT_LIBRARY_QUICK_TABS: { id: ComponentLibraryHub; label: string }[] = [
  { id: "all", label: "All" },
  { id: "templates", label: "Templates" },
  { id: "navigation", label: "Navigation" },
  { id: "page-headers", label: "Headers" },
  { id: "kpi-cards", label: "KPIs" },
  { id: "charts", label: "Charts" },
  { id: "tables", label: "Tables" },
  { id: "cards", label: "Cards" },
  { id: "forms", label: "Forms" },
  { id: "modals", label: "Modals" },
  { id: "drawers", label: "Drawers" },
  { id: "menus", label: "Menus" },
  { id: "popovers", label: "Popovers" },
  { id: "editors", label: "Editors" },
  { id: "feedback", label: "Feedback" },
];