import { getPortalAccessForEmail } from "@/lib/admin/portal-access";
import {
  portalPathAllowedForScopes,
  type PortalScopeId,
} from "@/lib/admin/portal-scopes";
import { getAdminSession } from "@/lib/auth/session";
import { NextResponse } from "next/server";

export type PortalApiSession = {
  email: string;
  kind: "owner" | "operator";
};

function forbidden(message = "Forbidden") {
  return NextResponse.json({ error: message }, { status: 403 });
}

/** Owners always pass. Operators need at least one scope that covers the API area. */
export async function requirePortalScopes(
  scopes: PortalScopeId | PortalScopeId[],
): Promise<PortalApiSession | NextResponse> {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const access = await getPortalAccessForEmail(session.email);
  if (!access) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (access.kind === "owner") {
    return { email: session.email, kind: "owner" };
  }

  const required = Array.isArray(scopes) ? scopes : [scopes];
  const allowed = required.some((id) => access.scopes.includes(id));
  if (!allowed) {
    return forbidden();
  }

  return { email: session.email, kind: "operator" };
}

export function isPortalApiError(
  value: PortalApiSession | NextResponse,
): value is NextResponse {
  return value instanceof NextResponse;
}

/** Map common admin API prefixes to a scope check path. */
export function apiPathRequiresScope(pathname: string): PortalScopeId | null {
  if (pathname.startsWith("/api/admin/crm")) return "pipeline.crm";
  if (pathname.startsWith("/api/admin/payment-links")) return "revenue.payment_links";
  if (pathname.startsWith("/api/admin/contracts")) return "revenue.contracts";
  if (pathname.startsWith("/api/admin/search")) return "agency.overview";
  if (pathname.startsWith("/api/admin/funnel")) return "agency.overview";
  if (pathname.startsWith("/api/admin/growth")) return "pipeline.growth";
  if (pathname.startsWith("/api/admin/instagram")) return "pipeline.instagram";
  if (pathname.startsWith("/api/admin/projects")) return "agency.projects";
  return null;
}

export function operatorMayAccessAdminPath(
  pathname: string,
  operatorScopes: PortalScopeId[],
): boolean {
  return portalPathAllowedForScopes(pathname, operatorScopes);
}