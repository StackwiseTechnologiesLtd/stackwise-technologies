import type { ComponentLibraryHub } from "./component-library-nav";

export type StackwiseComponentEntry = {
  slug: string;
  title: string;
  description: string;
  hub: ComponentLibraryHub;
};

/** In-repo Stackwise admin UI — see `docs/engineering/STACKWISE_UI.md`. */
export const STACKWISE_COMPONENT_ENTRIES: StackwiseComponentEntry[] = [
  {
    slug: "date-picker",
    title: "Date picker",
    description: "ISO date field with month grid popover (`YYYY-MM-DD`).",
    hub: "forms",
  },
  {
    slug: "time-picker",
    title: "Time picker",
    description: "24-hour time with flip-clock panel.",
    hub: "forms",
  },
  {
    slug: "color-picker",
    title: "Color picker",
    description: "Hex accent — swatches, custom input, three-tier chrome.",
    hub: "forms",
  },
  {
    slug: "file-picker",
    title: "File picker",
    description: "Drop zone, attachment rows, image gallery, quick view.",
    hub: "forms",
  },
  {
    slug: "select",
    title: "Select",
    description: "Single-choice dropdown with optional search, icons, descriptions.",
    hub: "forms",
  },
  {
    slug: "multi-select",
    title: "Multi select",
    description: "Multi-choice with tags, avatars, checkboxes in the panel.",
    hub: "forms",
  },
  {
    slug: "calendar",
    title: "Calendar",
    description: "Month / week / day content grid for scheduling UIs.",
    hub: "forms",
  },
  {
    slug: "admin-data-table",
    title: "Data table",
    description: "Sortable admin table with search, toolbar, and pagination footer.",
    hub: "tables",
  },
  {
    slug: "admin-panel-pagination",
    title: "Panel pagination",
    description: "Audit-style footer: range text plus « numbered pages ».",
    hub: "tables",
  },
  {
    slug: "system-status-card",
    title: "System status",
    description: "Uptime summary with 60-day capsule timeline, per-service bars, and status legend.",
    hub: "cards",
  },
  {
    slug: "metric-kpi-cards",
    title: "Metric KPI cards",
    description: "Finance KPI row — value, tick progress bar, delta vs prior period, optional menu.",
    hub: "kpi-cards",
  },
  {
    slug: "condition-status",
    title: "Condition status",
    description: "Filter rule row — field, operator, status values with dots, remove.",
    hub: "forms",
  },
  {
    slug: "execution-status-card",
    title: "Execution status",
    description: "Run summary — success rate, segmented bar, legend, and recent execution grid.",
    hub: "cards",
  },
  {
    slug: "add-card-modal",
    title: "Add card modal",
    description: "Payment method dialog — card fields, live preview, Stripe footnote, save/cancel.",
    hub: "auth-and-payments",
  },
  {
    slug: "sign-in-page",
    title: "Sign in page",
    description: "Auth layout — email sign-in, social buttons, and two-step OTP panel with trust badges.",
    hub: "auth-and-payments",
  },
  {
    slug: "run-credits-card",
    title: "Run credits",
    description: "Usage card — cycle donut, credits remaining, buy/top-up actions, and per-agent share table.",
    hub: "kpi-cards",
  },
  {
    slug: "user-profile-menu",
    title: "User profile menu",
    description: "Account popover — identity header, settings rows, theme toggle, and log out.",
    hub: "menus",
  },
  {
    slug: "transcript-diff-drawer",
    title: "Transcript diff drawer",
    description:
      "Regression drill-in — KPI header, transcript compare, prompt diff, diverging runs, and resolve actions.",
    hub: "drawers",
  },
  {
    slug: "live-console-drawer",
    title: "Live console drawer",
    description:
      "Active scan console — step progress, agent log stream, findings list, pause/stop controls.",
    hub: "drawers",
  },
  {
    slug: "repo-scan-drawer",
    title: "Repo scan drawer",
    description:
      "Repository security hub — scan history chart, branches, open findings, scan toggles.",
    hub: "drawers",
  },
  {
    slug: "live-eval-drawer",
    title: "Live eval drawer",
    description:
      "Simulation live view — run progress, transcript, judge scores, tool calls, stop controls.",
    hub: "drawers",
  },
  {
    slug: "alerts-by-day-card",
    title: "Alerts by day",
    description:
      "Stacked alert volume — routine vs escalated bars, day/week range, average reference line, and bar tooltips.",
    hub: "feedback",
  },
];

export function stackwiseComponentCount(hub: ComponentLibraryHub): number {
  if (hub === "all") return STACKWISE_COMPONENT_ENTRIES.length;
  if (hub === "design-systems" || hub === "templates") return 0;
  return STACKWISE_COMPONENT_ENTRIES.filter((e) => e.hub === hub).length;
}