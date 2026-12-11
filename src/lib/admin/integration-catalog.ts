import { isPlatformSessionActive } from "@/lib/growth/platform-session";
import type {
  GrowthPlatform,
  PlatformCredentialStatus,
} from "@/lib/growth/types";
import type { IntegrationAppFlags } from "@/lib/integrations/app-flags";
import type { IntegrationServiceStatus } from "@/lib/integrations/repository";

export type { IntegrationAppFlags };

export type IntegrationCategory =
  | "Communication"
  | "Finance"
  | "Pipeline"
  | "Search"
  | "Platform";

export type IntegrationAppMark =
  | "slack"
  | "paystack"
  | "instagram"
  | "linkedin"
  | "x"
  | "firecrawl"
  | "huginn"
  | "freehire"
  | "crm";

export type IntegrationCatalogApp = {
  id: string;
  name: string;
  href: string;
  /** Where “Connect” goes when not yet connected (defaults to href). */
  connectHref?: string;
  category: IntegrationCategory;
  action: string;
  detail: string;
  features: string[];
  essential?: boolean;
  recommended?: boolean;
  mark: IntegrationAppMark;
  statusFlag?: keyof IntegrationAppFlags;
  /** LinkedIn / X login cookie in `growth_platform_credentials`. */
  statusPlatform?: GrowthPlatform;
  statusIds?: IntegrationServiceStatus["id"][];
};

export const INTEGRATION_CATEGORIES: IntegrationCategory[] = [
  "Communication",
  "Finance",
  "Pipeline",
  "Search",
  "Platform",
];

/** Default integrations tab; category tabs list non-recommended apps in that area. */
export type IntegrationBrowseTab = "Recommended" | "All" | IntegrationCategory;

export const INTEGRATION_BROWSE_TABS: IntegrationBrowseTab[] = [
  "Recommended",
  ...INTEGRATION_CATEGORIES,
  "All",
];

export function integrationMatchesBrowseTab(
  app: IntegrationCatalogApp,
  tab: IntegrationBrowseTab,
): boolean {
  if (tab === "Recommended") return Boolean(app.recommended);
  if (tab === "All") return true;
  return app.category === tab && !app.recommended;
}

export const INTEGRATION_CATALOG: IntegrationCatalogApp[] = [
  {
    id: "slack",
    name: "Slack",
    href: "/admin/growth/settings",
    category: "Communication",
    action: "Morning notes and the yes or no before a send",
    detail: "Marc’s morning note, and the approval ask before a client email goes out.",
    features: ["Post the morning standup", "Ask before outreach goes out"],
    essential: true,
    recommended: true,
    mark: "slack",
    statusFlag: "slack",
  },
  {
    id: "paystack",
    name: "Paystack",
    href: "/admin/payment-links",
    category: "Finance",
    action: "Payment links, subscriptions, and cleared money",
    detail: "Payment links, subscriptions, and the money that has actually cleared.",
    features: ["Open a payment link", "See subscriptions that have cleared"],
    essential: true,
    recommended: true,
    mark: "paystack",
    statusFlag: "paystack",
  },
  {
    id: "instagram",
    name: "Instagram",
    href: "/admin/instagram/connection",
    connectHref: "/admin/instagram/connection",
    category: "Communication",
    action: "See comment and DM delivery",
    detail: "Comment and DM delivery through Meta. Marc can see it. He does not reply yet.",
    features: ["See whether a Meta app is connected", "Read delivery. He does not reply"],
    recommended: true,
    mark: "instagram",
    statusIds: ["instagram"],
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    href: "/admin/growth/linkedin",
    connectHref: "/admin/growth/connect?platform=linkedin",
    category: "Pipeline",
    action: "Harvested conversations and job posts",
    detail: "Sign in once, then harvested conversations and job posts flow into the pipeline.",
    features: ["Connect a session in Chromium", "See harvested conversations and jobs"],
    recommended: true,
    mark: "linkedin",
    statusPlatform: "linkedin",
  },
  {
    id: "x",
    name: "X",
    href: "/admin/growth/inbox",
    connectHref: "/admin/growth/connect?platform=x",
    category: "Communication",
    action: "Posts and hiring replies in the inbox",
    detail: "Posts and hiring replies pulled into the inbox.",
    features: ["See posts pulled into the inbox"],
    mark: "x",
    statusPlatform: "x",
  },
  {
    id: "firecrawl",
    name: "Firecrawl",
    href: "/admin/growth/discover",
    category: "Search",
    action: "Web search for a company to write to",
    detail: "The web search Marc uses when he looks for a company to write to.",
    features: ["Search the web for a company", "Draft only after you approve the send"],
    mark: "firecrawl",
    statusFlag: "firecrawl",
  },
  {
    id: "huginn",
    name: "Huginn",
    href: "/admin/growth/settings",
    category: "Pipeline",
    action: "Webhook leads from agents beside this admin",
    detail: "Webhook leads from the agents you run beside this admin.",
    features: ["See leads that arrived by webhook"],
    mark: "huginn",
    statusIds: ["huginn"],
  },
  {
    id: "freehire",
    name: "freehire",
    href: "/admin/growth/jobs",
    category: "Pipeline",
    action: "Job posts in the jobs inbox",
    detail: "Job posts ingested into the jobs inbox.",
    features: ["See job posts that were ingested"],
    mark: "freehire",
    statusIds: ["freehire"],
  },
  {
    id: "crm",
    name: "CRM",
    href: "/admin/crm",
    category: "Platform",
    action: "Deals, companies, and pipeline stages",
    detail: "In-repo CRM on Neon — no Twenty Cloud or iframe.",
    features: ["Auto-sync on ingest", "Marc reads pipeline and moves stages"],
    essential: true,
    mark: "crm",
    statusIds: ["crm"],
  },
];

export type IntegrationStatusRow = Pick<
  IntegrationServiceStatus,
  "id" | "configured" | "lastEventAt" | "lastSuccessAt" | "lastDetail"
>;

export function integrationConnectHref(app: IntegrationCatalogApp): string {
  return app.connectHref ?? app.href;
}

export function isIntegrationAppConnected(
  app: IntegrationCatalogApp,
  services: IntegrationStatusRow[],
  flags: IntegrationAppFlags,
  platformSessions?: PlatformCredentialStatus[],
): boolean {
  if (app.statusPlatform) {
    return isPlatformSessionActive(platformSessions, app.statusPlatform);
  }
  if (app.statusFlag) return flags[app.statusFlag];
  if (!app.statusIds?.length) return false;
  return app.statusIds.some((id) => {
    if (id === "crm") {
      const crm = services.find((s) => s.id === "crm");
      return crm?.configured ?? true;
    }
    const service = services.find((item) => item.id === id);
    if (!service?.configured) return false;
    if (id === "harvest" || id === "linkedin_jobs") {
      return Boolean(service.lastSuccessAt || service.lastEventAt);
    }
    return true;
  });
}

export function integrationActionHref(
  app: IntegrationCatalogApp,
  connected: boolean,
): string {
  return connected ? app.href : integrationConnectHref(app);
}