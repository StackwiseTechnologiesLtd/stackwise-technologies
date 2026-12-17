/** Grantable admin areas (owners always have full access). */
export type PortalScopeId =
  | "agency.overview"
  | "agency.projects"
  | "agency.content_calendar"
  | "revenue.payment_links"
  | "revenue.contracts"
  | "revenue.subscriptions"
  | "revenue.withdraw"
  | "revenue.audit_logs"
  | "brand.guidelines"
  | "brand.portal_admin"
  | "pipeline.crm"
  | "pipeline.growth"
  | "pipeline.instagram";

export type PortalScopeDef = {
  id: PortalScopeId;
  label: string;
  description: string;
  /** Route prefixes unlocked in AdminShell */
  paths: string[];
  /** Exact match only (e.g. /admin overview) */
  exactPaths?: string[];
};

export type PortalScopeGroup = {
  id: string;
  label: string;
  scopes: PortalScopeDef[];
};

export const PORTAL_SCOPE_GROUPS: PortalScopeGroup[] = [
  {
    id: "agency",
    label: "Agency",
    scopes: [
      {
        id: "agency.overview",
        label: "Home and overview",
        description: "Marc’s home and the agency dashboard",
        paths: [],
        exactPaths: [
          "/admin",
          "/admin/overview",
          "/admin/integrations",
          "/admin/conversations",
          "/admin/funnel",
        ],
      },
      {
        id: "agency.projects",
        label: "Projects",
        description: "Client delivery and project workspace",
        paths: ["/admin/projects"],
      },
      {
        id: "agency.content_calendar",
        label: "Content calendar",
        description: "Scripts, schedule, and media",
        paths: ["/admin/content-calendar", "/admin/notifications"],
      },
    ],
  },
  {
    id: "revenue",
    label: "Revenue",
    scopes: [
      {
        id: "revenue.payment_links",
        label: "Payment links",
        description: "Create and manage Paystack links",
        paths: ["/admin/payment-links", "/admin/integrations"],
      },
      {
        id: "revenue.contracts",
        label: "Agreements",
        description: "Contracts and signatures",
        paths: ["/admin/contracts"],
      },
      {
        id: "revenue.subscriptions",
        label: "Subscriptions",
        description: "Maintenance billing",
        paths: ["/admin/subscriptions"],
      },
      {
        id: "revenue.withdraw",
        label: "Withdraw",
        description: "Payout balances",
        paths: ["/admin/withdraw"],
      },
      {
        id: "revenue.audit_logs",
        label: "Payment access logs",
        description: "Audit trail for payment pages",
        paths: ["/admin/audit-logs"],
      },
    ],
  },
  {
    id: "brand",
    label: "Brand",
    scopes: [
      {
        id: "brand.guidelines",
        label: "Brand guidelines",
        description: "Edit internal brand systems",
        paths: [
          "/admin/brand-guidelines",
          "/admin/brand/components",
          "/admin/brand/email-samples",
        ],
      },
      {
        id: "brand.portal_admin",
        label: "Brand client access",
        description: "Invite clients to brand portals (admin)",
        paths: ["/admin/brand-portal"],
      },
    ],
  },
  {
    id: "pipeline",
    label: "Pipeline & growth",
    scopes: [
      {
        id: "pipeline.crm",
        label: "CRM pipeline",
        description: "Deals, companies, and tasks",
        paths: ["/admin/crm"],
      },
      {
        id: "pipeline.growth",
        label: "Growth tools",
        description: "Inbox, LinkedIn, jobs, discover, outreach, connect, settings",
        paths: ["/admin/growth", "/admin/integrations"],
      },
      {
        id: "pipeline.instagram",
        label: "Instagram DM",
        description: "Automations, inbox, and activity (not Meta secrets)",
        paths: ["/admin/instagram"],
      },
    ],
  },
];

export const ALL_PORTAL_SCOPE_IDS: PortalScopeId[] = PORTAL_SCOPE_GROUPS.flatMap((g) =>
  g.scopes.map((s) => s.id),
);

const SCOPE_BY_ID = new Map<PortalScopeId, PortalScopeDef>(
  PORTAL_SCOPE_GROUPS.flatMap((g) => g.scopes.map((s) => [s.id, s] as const)),
);

export function isPortalScopeId(value: string): value is PortalScopeId {
  return SCOPE_BY_ID.has(value as PortalScopeId);
}

export function parsePortalScopeIds(values: unknown): PortalScopeId[] {
  if (!Array.isArray(values)) return [];
  const out: PortalScopeId[] = [];
  for (const v of values) {
    if (typeof v === "string" && isPortalScopeId(v) && !out.includes(v)) {
      out.push(v);
    }
  }
  return out;
}

export function pathPrefixesForScopes(scopes: PortalScopeId[]): string[] {
  const prefixes = new Set<string>();
  for (const id of scopes) {
    const def = SCOPE_BY_ID.get(id);
    if (!def) continue;
    for (const p of def.paths) prefixes.add(p);
    for (const p of def.exactPaths ?? []) prefixes.add(p);
  }
  return [...prefixes];
}

export function portalPathAllowedForScopes(
  pathname: string,
  scopes: PortalScopeId[],
): boolean {
  if (scopes.length === 0) return false;
  for (const id of scopes) {
    const def = SCOPE_BY_ID.get(id);
    if (!def) continue;
    for (const exact of def.exactPaths ?? []) {
      if (pathname === exact) return true;
    }
    for (const prefix of def.paths) {
      if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return true;
    }
  }
  return false;
}

export function defaultRedirectForScopes(scopes: PortalScopeId[]): string {
  const order: PortalScopeId[] = [
    "agency.overview",
    "agency.content_calendar",
    "pipeline.instagram",
    "pipeline.crm",
    "pipeline.growth",
    "agency.projects",
    "revenue.payment_links",
    "brand.guidelines",
  ];
  for (const id of order) {
    if (!scopes.includes(id)) continue;
    const def = SCOPE_BY_ID.get(id);
    if (!def) continue;
    if (def.exactPaths?.[0]) return def.exactPaths[0];
    if (def.paths[0]) return def.paths[0];
  }
  const prefixes = pathPrefixesForScopes(scopes);
  return prefixes[0] ?? "/admin/login";
}

export function scopeLabel(id: PortalScopeId): string {
  return SCOPE_BY_ID.get(id)?.label ?? id;
}

export const PORTAL_SCOPE_INSTAGRAM: PortalScopeId = "pipeline.instagram";
export const PORTAL_SCOPE_CONTENT_CALENDAR: PortalScopeId = "agency.content_calendar";