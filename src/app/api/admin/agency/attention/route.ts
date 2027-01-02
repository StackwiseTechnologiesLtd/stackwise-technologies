import { getAdminSession } from "@/lib/auth/session";
import { previewAgencyAlertDigest } from "@/lib/admin/run-agency-alert-digest";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Mirrors Overview “Due soon” and the agency alert email item list. */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const preview = await previewAgencyAlertDigest();
    return NextResponse.json(
      {
        items: preview.items,
        wouldSendEmail: preview.wouldSend,
        recipientsConfigured: preview.recipients.length,
        recipients: preview.recipients,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=30, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load attention";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}