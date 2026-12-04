import { NextResponse } from "next/server";
import { getPortalAccessForEmail } from "@/lib/admin/portal-access";
import { getAdminSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const access = await getPortalAccessForEmail(session.email);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({
    kind: access.kind,
    defaultRedirect: access.defaultRedirect,
    allowedPathPrefixes: access.allowedPathPrefixes,
    scopes: access.scopes,
    hasInstagram: access.hasInstagram,
    hasContentCalendar: access.hasContentCalendar,
  });
}