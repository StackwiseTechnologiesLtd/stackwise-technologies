import { claimPaymentEmailSend } from "@/lib/db/payment-audit";
import { savePaymentLink } from "@/lib/db/payment-links";
import {
  sendPaymentLinkEmail,
  sendPaymentLinkReminderEmail,
  sendPaymentReceiptEmails,
} from "@/lib/emails/payments";
import { validateRecipientEmail } from "@/lib/growth/recipient-email";
import type { PaymentLink } from "@/lib/payments/types";

export type PaymentCustomerEmailResult =
  | { outcome: "sent" }
  | { outcome: "duplicate_skipped"; reason: string }
  | { outcome: "invalid_email"; reason: string };

export async function validatePaymentCustomerEmail(
  link: PaymentLink,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const email = link.customerEmail?.trim() ?? "";
  const check = await validateRecipientEmail(email);
  if (!check.ok) return { ok: false, reason: check.reason ?? "Invalid customer email" };
  return { ok: true };
}

export async function sendValidatedPaymentLinkInvoice(
  link: PaymentLink,
  options?: { intentionalResend?: boolean; auditMetadata?: Record<string, unknown> },
): Promise<PaymentCustomerEmailResult> {
  const valid = await validatePaymentCustomerEmail(link);
  if (!valid.ok) return { outcome: "invalid_email", reason: valid.reason };

  const withinMinutes = options?.intentionalResend ? 1 : 3;
  const claimed = await claimPaymentEmailSend({
    paymentLinkId: link.id,
    event: "INVOICE_EMAIL_SENT",
    withinMinutes,
    metadata: {
      intentionalResend: Boolean(options?.intentionalResend),
      ...options?.auditMetadata,
    },
  });
  if (!claimed) {
    return {
      outcome: "duplicate_skipped",
      reason: "Invoice email already sent for this link in the last few minutes",
    };
  }

  try {
    await sendPaymentLinkEmail(link);
    return { outcome: "sent" };
  } catch (error) {
    console.error("[payments] invoice email failed after claim", link.id, error);
    throw error;
  }
}

export async function sendValidatedPaymentLinkReminder(
  link: PaymentLink,
): Promise<PaymentCustomerEmailResult> {
  const valid = await validatePaymentCustomerEmail(link);
  if (!valid.ok) return { outcome: "invalid_email", reason: valid.reason };

  const claimed = await claimPaymentEmailSend({
    paymentLinkId: link.id,
    event: "REMINDER_EMAIL_SENT",
    withinMinutes: 3,
  });
  if (!claimed) {
    return {
      outcome: "duplicate_skipped",
      reason: "Reminder email already sent for this link in the last few minutes",
    };
  }

  await sendPaymentLinkReminderEmail(link);
  return { outcome: "sent" };
}

/** Atomic receipt_sent_at claim prevents duplicate receipt blasts on webhook retry. */
export async function sendValidatedPaymentReceipts(
  link: PaymentLink,
  options?: { forceResend?: boolean },
): Promise<PaymentCustomerEmailResult> {
  if (link.status !== "PAID") {
    return { outcome: "invalid_email", reason: "Invoice is not paid" };
  }

  const valid = await validatePaymentCustomerEmail(link);
  if (!valid.ok) return { outcome: "invalid_email", reason: valid.reason };

  if (link.receiptSentAt && !options?.forceResend) {
    return { outcome: "duplicate_skipped", reason: "Receipt already sent for this payment" };
  }

  const withinMinutes = options?.forceResend ? 1 : 3;
  const claimed = await claimPaymentEmailSend({
    paymentLinkId: link.id,
    event: "RECEIPT_EMAIL_SENT",
    withinMinutes,
    metadata: { forceResend: Boolean(options?.forceResend) },
  });
  if (!claimed) {
    const recentOnly = Boolean(link.receiptSentAt || options?.forceResend);
    return {
      outcome: "duplicate_skipped",
      reason: recentOnly
        ? "Receipt email already sent in the last few minutes"
        : "Receipt already sent for this payment",
    };
  }

  try {
    await sendPaymentReceiptEmails(link);
  } catch (error) {
    console.error("[payments] receipt email failed after claim", link.id, error);
    throw error;
  }

  await savePaymentLink({
    ...link,
    receiptSentAt: Date.now(),
    updatedAt: Date.now(),
  });

  return { outcome: "sent" };
}