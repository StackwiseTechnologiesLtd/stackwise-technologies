import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { recordPaymentAudit } from "@/lib/db/payment-audit";
import { resendPaymentReceipt } from "@/lib/payments/manual-payment";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const link = await resendPaymentReceipt(id);
    recordPaymentAudit(link.id, "RECEIPT_EMAIL_SENT", request.headers, {
      adminEmail: session.email,
      customerEmail: link.customerEmail,
    });
    return NextResponse.json({ link });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to send receipt";
    const status = message.includes("not found")
      ? 404
      : message.includes("last few minutes")
        ? 409
        : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
