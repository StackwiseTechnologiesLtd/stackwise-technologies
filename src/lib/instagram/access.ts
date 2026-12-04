import { isAllowedPortalLogin } from "@/lib/admin/portal-access";
import { PORTAL_SCOPE_INSTAGRAM } from "@/lib/admin/portal-scopes";
import { getScopeGrantForEmail } from "@/lib/admin/scope-grants-repository";
import { isAllowedAdminEmail, normalizeAdminEmail } from "@/lib/otp/identity";
import { getInstagramGrantForEmail } from "@/lib/instagram/grants-repository";
import { listAccounts } from "@/lib/instagram/repository";

export type InstagramAccess = {
  kind: "owner" | "operator";
  email: string;
  /** Owners: null = all accounts. Operators: explicit id list (never null). */
  accountIds: string[] | null;
  canManageMetaApps: boolean;
  canManageTeam: boolean;
};

export async function getInstagramAccessForEmail(
  email: string,
): Promise<InstagramAccess | null> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;

  if (isAllowedAdminEmail(normalized)) {
    return {
      kind: "owner",
      email: normalized,
      accountIds: null,
      canManageMetaApps: true,
      canManageTeam: true,
    };
  }

  const scopeGrant = await getScopeGrantForEmail(normalized);
  const grant = await getInstagramGrantForEmail(normalized);
  const hasInstagramScope = scopeGrant?.scopes.includes(PORTAL_SCOPE_INSTAGRAM);
  if (!hasInstagramScope && !grant) return null;

  const accountIdFilter =
    scopeGrant?.instagramAccountId ?? grant?.instagramAccountId ?? null;

  let accountIds: string[];
  if (accountIdFilter) {
    accountIds = [accountIdFilter];
  } else {
    const active = (await listAccounts()).filter((a) => a.status === "active");
    accountIds = active.map((a) => a.id);
  }

  return {
    kind: "operator",
    email: normalized,
    accountIds,
    canManageMetaApps: false,
    canManageTeam: false,
  };
}

export async function isAllowedAdminOrInstagramLogin(email: string): Promise<boolean> {
  return isAllowedPortalLogin(email);
}

export function accountAllowed(
  access: InstagramAccess,
  accountId: string,
): boolean {
  if (!access.accountIds) return true;
  return access.accountIds.includes(accountId);
}

export function filterByAccountAccess<T extends { id: string }>(
  items: T[],
  access: InstagramAccess,
): T[] {
  if (!access.accountIds) return items;
  return items.filter((item) => access.accountIds!.includes(item.id));
}

export function filterCampaignsByAccountAccess<
  T extends { accountId: string },
>(items: T[], access: InstagramAccess): T[] {
  if (!access.accountIds) return items;
  return items.filter((item) => access.accountIds!.includes(item.accountId));
}