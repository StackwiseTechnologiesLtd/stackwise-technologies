import { hasRecentPaymentEmailAudit } from "@/lib/db/payment-audit";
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
  options?: { intentionalResend?: boolean },
): Promise<PaymentCustomerEmailResult> {
  const valid = await validatePaymentCustomerEmail(link);
  if (!valid.ok) return { outcome: "invalid_email", reason: valid.reason };

  if (!options?.intentionalResend) {
    const dup = await hasRecentPaymentEmailAudit({
      paymentLinkId: link.id,
      event: "INVOICE_EMAIL_SENT",
    });
    if (dup) {
      return {
        outcome: "duplicate_skipped",
        reason: "Invoice email already sent for this link in the last few minutes",
      };
    }
  }

  await sendPaymentLinkEmail(link);
  return { outcome: "sent" };
}

export async function sendValidatedPaymentLinkReminder(
  link: PaymentLink,
): Promise<PaymentCustomerEmailResult> {
  const valid = await validatePaymentCustomerEmail(link);
  if (!valid.ok) return { outcome: "invalid_email", reason: valid.reason };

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

  if (options?.forceResend) {
    const dup = await hasRecentPaymentEmailAudit({
      paymentLinkId: link.id,
      event: "RECEIPT_EMAIL_SENT",
    });
    if (dup) {
      return {
        outcome: "duplicate_skipped",
        reason: "Receipt email already sent in the last few minutes",
      };
    }
  } else if (link.receiptSentAt) {
    return { outcome: "duplicate_skipped", reason: "Receipt already sent for this payment" };
  }

  await sendPaymentReceiptEmails(link);

  await savePaymentLink({
    ...link,
    receiptSentAt: Date.now(),
    updatedAt: Date.now(),
  });

  return { outcome: "sent" };
}