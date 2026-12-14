import type { PortalScopeId } from "@/lib/admin/portal-scopes";

/** Named roles from Agency Ops Phase G — map to portal scope grants. Owners use `ADMIN_EMAILS`. */
export const adminMemberRoleIds = [
  "sales",
  "delivery",
  "finance",
  "instagram_operator",
] as const;

export type AdminMemberRoleId = (typeof adminMemberRoleIds)[number];

export type AdminMemberRolePreset = {
  id: AdminMemberRoleId;
  label: string;
  description: string;
  scopes: PortalScopeId[];
};

export const ADMIN_MEMBER_ROLE_PRESETS: AdminMemberRolePreset[] = [
  {
    id: "sales",
    label: "Sales",
    description: "CRM, growth tools, funnel overview",
    scopes: [
      "agency.overview",
      "pipeline.crm",
      "pipeline.growth",
    ],
  },
  {
    id: "delivery",
    label: "Delivery",
    description: "Projects and client delivery workspace",
    scopes: ["agency.overview", "agency.projects"],
  },
  {
    id: "finance",
    label: "Finance",
    description: "Payment links, agreements, payouts, audit logs",
    scopes: [
      "agency.overview",
      "revenue.payment_links",
      "revenue.contracts",
      "revenue.subscriptions",
      "revenue.withdraw",
      "revenue.audit_logs",
    ],
  },
  {
    id: "instagram_operator",
    label: "Instagram operator",
    description: "Instagram DM automations and inbox only",
    scopes: ["pipeline.instagram"],
  },
];

const PRESET_BY_ID = new Map(ADMIN_MEMBER_ROLE_PRESETS.map((p) => [p.id, p]));

export function adminRolePreset(
  role: AdminMemberRoleId,
): AdminMemberRolePreset | undefined {
  return PRESET_BY_ID.get(role);
}

export function scopesForAdminRole(role: AdminMemberRoleId): PortalScopeId[] {
  return [...(PRESET_BY_ID.get(role)?.scopes ?? [])];
}

export function isAdminMemberRoleId(value: string): value is AdminMemberRoleId {
  return adminMemberRoleIds.includes(value as AdminMemberRoleId);
}