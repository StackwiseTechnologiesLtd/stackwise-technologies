import { NextResponse } from "next/server";
import { searchAgencyEntities } from "@/lib/admin/agency-search";
import { getAdminSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = new URL(request.url).searchParams.get("q") ?? "";
  const hits = await searchAgencyEntities(q);
  return NextResponse.json({ q: q.trim(), hits });
}