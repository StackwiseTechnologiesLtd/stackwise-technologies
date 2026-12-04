import { getContentCalendarGrantForEmail } from "@/lib/content-calendar/grants-repository";
import { getInstagramGrantForEmail } from "@/lib/instagram/grants-repository";
import {
  defaultRedirectForScopes,
  pathPrefixesForScopes,
  PORTAL_SCOPE_CONTENT_CALENDAR,
  PORTAL_SCOPE_INSTAGRAM,
  portalPathAllowedForScopes,
  type PortalScopeId,
} from "@/lib/admin/portal-scopes";
import { getScopeGrantForEmail } from "@/lib/admin/scope-grants-repository";
import { isAllowedAdminEmail, normalizeAdminEmail } from "@/lib/otp/identity";

export type PortalAccessKind = "owner" | "operator";

export type PortalAccess = {
  kind: PortalAccessKind;
  email: string;
  allowedPathPrefixes: string[];
  scopes: PortalScopeId[];
  defaultRedirect: string;
  hasInstagram: boolean;
  hasContentCalendar: boolean;
};

const LOGIN_PREFIX = "/admin/login";

export function portalPathAllowed(pathname: string, access: PortalAccess): boolean {
  if (access.kind === "owner") return true;
  if (pathname === LOGIN_PREFIX || pathname.startsWith(`${LOGIN_PREFIX}/`)) return true;
  if (pathname.startsWith("/admin/members")) return false;
  if (access.scopes.length > 0) {
    return portalPathAllowedForScopes(pathname, access.scopes);
  }
  return access.allowedPathPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

async function legacyScopesForEmail(
  normalized: string,
): Promise<PortalScopeId[]> {
  const [igGrant, calGrant] = await Promise.all([
    getInstagramGrantForEmail(normalized),
    getContentCalendarGrantForEmail(normalized),
  ]);
  const scopes: PortalScopeId[] = [];
  if (igGrant) scopes.push(PORTAL_SCOPE_INSTAGRAM);
  if (calGrant) scopes.push(PORTAL_SCOPE_CONTENT_CALENDAR);
  return scopes;
}

export async function getPortalAccessForEmail(
  email: string,
): Promise<PortalAccess | null> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;

  if (isAllowedAdminEmail(normalized)) {
    return {
      kind: "owner",
      email: normalized,
      allowedPathPrefixes: ["/admin"],
      scopes: [],
      defaultRedirect: "/admin",
      hasInstagram: true,
      hasContentCalendar: true,
    };
  }

  const scopeGrant = await getScopeGrantForEmail(normalized);
  if (scopeGrant && scopeGrant.scopes.length > 0) {
    const scopes = scopeGrant.scopes;
    return {
      kind: "operator",
      email: normalized,
      allowedPathPrefixes: pathPrefixesForScopes(scopes),
      scopes,
      defaultRedirect: defaultRedirectForScopes(scopes),
      hasInstagram: scopes.includes(PORTAL_SCOPE_INSTAGRAM),
      hasContentCalendar: scopes.includes(PORTAL_SCOPE_CONTENT_CALENDAR),
    };
  }

  const legacyScopes = await legacyScopesForEmail(normalized);
  if (legacyScopes.length === 0) return null;

  return {
    kind: "operator",
    email: normalized,
    allowedPathPrefixes: pathPrefixesForScopes(legacyScopes),
    scopes: legacyScopes,
    defaultRedirect: defaultRedirectForScopes(legacyScopes),
    hasInstagram: legacyScopes.includes(PORTAL_SCOPE_INSTAGRAM),
    hasContentCalendar: legacyScopes.includes(PORTAL_SCOPE_CONTENT_CALENDAR),
  };
}

export async function isAllowedPortalLogin(email: string): Promise<boolean> {
  const access = await getPortalAccessForEmail(email);
  return Boolean(access);
}

export async function memberHasInstagramScope(email: string): Promise<boolean> {
  const access = await getPortalAccessForEmail(email);
  return Boolean(access?.hasInstagram);
}