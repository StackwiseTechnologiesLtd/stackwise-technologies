import { NextResponse } from "next/server";
import { searchAgencyEntities } from "@/lib/admin/agency-search";
import { isPortalApiError, requirePortalScopes } from "@/lib/admin/portal-api-auth";

export async function GET(request: Request) {
  const session = await requirePortalScopes("agency.overview");
  if (isPortalApiError(session)) return session;

  const q = new URL(request.url).searchParams.get("q") ?? "";
  const hits = await searchAgencyEntities(q);
  return NextResponse.json({ q: q.trim(), hits });
}