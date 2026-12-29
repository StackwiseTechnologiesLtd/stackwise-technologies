import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getCompanyPulse } from "@/lib/ops/company-pulse";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const pulse = await getCompanyPulse();
    return NextResponse.json(pulse ?? { headline: "Database not configured." }, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=120" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Pulse failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}