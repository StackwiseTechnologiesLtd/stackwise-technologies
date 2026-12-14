import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getMaintenanceSubscriptionById } from "@/lib/db/maintenance-subscriptions";
import { sendValidatedMaintenanceSubscriptionEmail } from "@/lib/subscriptions/subscription-email-send";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const subscription = await getMaintenanceSubscriptionById(id);
  if (!subscription) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const resend = subscription.sentAt != null;
  const result = await sendValidatedMaintenanceSubscriptionEmail(subscription.id, {
    intentionalResend: resend,
  });
  if (result.outcome === "not_found") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (result.outcome === "duplicate_skipped") {
    return NextResponse.json({ error: result.reason }, { status: 409 });
  }
  if (result.outcome === "invalid_email") {
    return NextResponse.json({ error: result.reason }, { status: 400 });
  }

  return NextResponse.json({ subscription: result.subscription });
}
