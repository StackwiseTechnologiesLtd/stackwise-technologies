import { authorizeAgencyAlertCron } from "@/lib/admin/agency-alert-config";
import { runInvoicePaymentReminders } from "@/lib/admin/run-invoice-reminders";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = authorizeAgencyAlertCron(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dryRun = searchParams.get("dry") === "1";
  const force = searchParams.get("force") === "1";

  try {
    const result = await runInvoicePaymentReminders({ dryRun, force });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 503 });
    }
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invoice reminders failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}