import { getContentCalendarGrantForEmail } from "@/lib/content-calendar/grants-repository";
import { getInstagramGrantForEmail } from "@/lib/instagram/grants-repository";
import { isAllowedAdminEmail, normalizeAdminEmail } from "@/lib/otp/identity";

export type PortalAccessKind = "owner" | "operator";

export type PortalAccess = {
  kind: PortalAccessKind;
  email: string;
  /** Route prefixes the user may open (in addition to /admin/login). */
  allowedPathPrefixes: string[];
  defaultRedirect: string;
  hasInstagram: boolean;
  hasContentCalendar: boolean;
};

const LOGIN_PREFIX = "/admin/login";

export function portalPathAllowed(pathname: string, access: PortalAccess): boolean {
  if (access.kind === "owner") return true;
  if (pathname === LOGIN_PREFIX || pathname.startsWith(`${LOGIN_PREFIX}/`)) return true;
  return access.allowedPathPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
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
      defaultRedirect: "/admin",
      hasInstagram: true,
      hasContentCalendar: true,
    };
  }

  const [igGrant, calGrant] = await Promise.all([
    getInstagramGrantForEmail(normalized),
    getContentCalendarGrantForEmail(normalized),
  ]);

  if (!igGrant && !calGrant) return null;

  const prefixes: string[] = [];
  if (igGrant) prefixes.push("/admin/instagram");
  if (calGrant) prefixes.push("/admin/content-calendar");

  let defaultRedirect = "/admin/content-calendar";
  if (calGrant) defaultRedirect = "/admin/content-calendar";
  else if (igGrant) defaultRedirect = "/admin/instagram";

  return {
    kind: "operator",
    email: normalized,
    allowedPathPrefixes: prefixes,
    defaultRedirect,
    hasInstagram: Boolean(igGrant),
    hasContentCalendar: Boolean(calGrant),
  };
}

export async function isAllowedPortalLogin(email: string): Promise<boolean> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return false;
  if (isAllowedAdminEmail(normalized)) return true;
  const [ig, cal] = await Promise.all([
    getInstagramGrantForEmail(normalized),
    getContentCalendarGrantForEmail(normalized),
  ]);
  return Boolean(ig || cal);
}