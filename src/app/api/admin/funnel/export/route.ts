import { NextResponse } from "next/server";
import {
  funnelReportToCsv,
  getAgencyFunnelReport,
  parseFunnelWindowParam,
} from "@/lib/admin/funnel";
import { getAdminSession } from "@/lib/auth/session";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const days = parseFunnelWindowParam(new URL(request.url).searchParams.get("days"));
  const report = await getAgencyFunnelReport(days);
  if (!report) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const csv = funnelReportToCsv(report);
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="stackwise-funnel-${days}d-${stamp}.csv"`,
    },
  });
}