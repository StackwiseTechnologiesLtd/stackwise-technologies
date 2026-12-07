import { authorizeAgencyAlertCron } from "@/lib/admin/agency-alert-config";
import { runContentDailyDigest } from "@/lib/content-calendar/run-daily-digest";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = authorizeAgencyAlertCron(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "1";

  try {
    const result = await runContentDailyDigest({ force });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 503 });
    }
    return NextResponse.json({
      sent: result.sent,
      skipped: result.skipped,
      recipients: result.recipients,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Content digest failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}