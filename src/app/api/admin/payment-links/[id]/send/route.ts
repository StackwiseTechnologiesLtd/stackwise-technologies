import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { recordPaymentAudit } from "@/lib/db/payment-audit";
import { getPaymentLinkById, savePaymentLink } from "@/lib/db/payment-links";
import { sendValidatedPaymentLinkInvoice } from "@/lib/payments/payment-email-send";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const link = await getPaymentLinkById(id);
  if (!link) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const resend = link.status !== "DRAFT" && link.sentAt != null;

  try {
    const emailResult = await sendValidatedPaymentLinkInvoice(link, {
      intentionalResend: resend,
    });
    if (emailResult.outcome === "duplicate_skipped") {
      return NextResponse.json({ error: emailResult.reason }, { status: 409 });
    }
    if (emailResult.outcome === "invalid_email") {
      return NextResponse.json({ error: emailResult.reason }, { status: 400 });
    }
    const updated = await savePaymentLink({
      ...link,
      status: link.status === "DRAFT" ? "SENT" : link.status,
      sentAt: link.sentAt ?? Date.now(),
      updatedAt: Date.now(),
    });
    recordPaymentAudit(link.id, "INVOICE_EMAIL_SENT", request.headers, {
      adminEmail: session.email,
      resend,
      customerEmail: link.customerEmail,
    });
    return NextResponse.json({ link: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send email" },
      { status: 500 },
    );
  }
}
