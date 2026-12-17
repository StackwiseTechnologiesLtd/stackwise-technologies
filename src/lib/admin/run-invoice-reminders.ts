import {
  invoiceReminderDayKey,
  invoiceReminderIncludeTestLinks,
  invoiceReminderMaxAgeDays,
  invoiceReminderMinDaysOpen,
  invoiceReminderOwnerRecipients,
  invoiceReminderOwnerSummary,
  invoiceRemindersEnabled,
} from "@/lib/admin/invoice-reminder-config";
import { publicSiteBase } from "@/lib/admin/agency-alert-config";
import {
  claimPaymentLinkReminder,
  listPaymentLinksEligibleForReminder,
  releasePaymentLinkReminder,
} from "@/lib/admin/invoice-reminders-repository";
import { sendEmail } from "@/lib/emails/sendEmail";
import {
  sendValidatedPaymentLinkReminder,
  validatePaymentCustomerEmail,
} from "@/lib/payments/payment-email-send";
import type { PaymentLink } from "@/lib/payments/types";

export type InvoiceReminderRunResult =
  | {
      ok: true;
      enabled: boolean;
      dryRun: boolean;
      dayKey: string;
      eligible: number;
      sent: number;
      skippedDuplicate: number;
      failed: number;
      sentLinks: Array<{ id: string; invoiceNumber: string; customerEmail: string }>;
    }
  | { ok: false; error: string };

function formatOwnerSummary(
  links: Array<{ link: PaymentLink; ok: boolean }>,
  base: string,
): { bodyText: string; bodyHtml: string } {
  const lines = links
    .filter((row) => row.ok)
    .map((row) => {
      const url = `${base}/admin/payment-links/${row.link.id}`;
      return `- ${row.link.invoiceNumber} · ${row.link.customerName} · ${row.link.customerEmail}\n  ${url}`;
    });
  const bodyText =
    lines.length > 0
      ? `Client payment reminders sent today:\n\n${lines.join("\n\n")}`
      : "No client reminders were sent (none eligible or all duplicates).";

  const lis = links
    .filter((row) => row.ok)
    .map((row) => {
      const url = `${base}/admin/payment-links/${row.link.id}`;
      return `<li style="margin:0 0 10px;font-size:13px;line-height:1.45;">
  <strong>${row.link.invoiceNumber}</strong> — ${row.link.customerName}<br />
  <span style="color:#64748b;font-size:12px;">${row.link.customerEmail}</span><br />
  <a href="${url}" style="color:#64748b;font-size:12px;">${url}</a>
</li>`;
    })
    .join("");

  const bodyHtml =
    lis.length > 0
      ? `<ul style="margin:0;padding-left:18px;">${lis}</ul>`
      : "<p style=\"margin:0;font-size:13px;color:#64748b;\">No reminders sent.</p>";

  return { bodyText, bodyHtml };
}

export async function runInvoicePaymentReminders(options?: {
  dryRun?: boolean;
  force?: boolean;
}): Promise<InvoiceReminderRunResult> {
  const dryRun = Boolean(options?.dryRun);
  const force = Boolean(options?.force);
  const enabled = invoiceRemindersEnabled();

  if (!enabled && !force) {
    return {
      ok: true,
      enabled: false,
      dryRun,
      dayKey: invoiceReminderDayKey(),
      eligible: 0,
      sent: 0,
      skippedDuplicate: 0,
      failed: 0,
      sentLinks: [],
    };
  }

  const dayKey = invoiceReminderDayKey();
  const minDays = invoiceReminderMinDaysOpen();
  const maxAge = invoiceReminderMaxAgeDays();
  const includeTest = invoiceReminderIncludeTestLinks();

  const eligible = await listPaymentLinksEligibleForReminder({
    minDaysOpen: minDays,
    maxAgeDays: maxAge,
    includeTest,
    limit: 40,
  });

  let sent = 0;
  let skippedDuplicate = 0;
  let failed = 0;
  const sentLinks: Array<{
    id: string;
    invoiceNumber: string;
    customerEmail: string;
  }> = [];
  const ownerRows: Array<{ link: PaymentLink; ok: boolean }> = [];

  for (const link of eligible) {
    if (dryRun) {
      sentLinks.push({
        id: link.id,
        invoiceNumber: link.invoiceNumber,
        customerEmail: link.customerEmail,
      });
      sent += 1;
      ownerRows.push({ link, ok: true });
      continue;
    }

    const valid = await validatePaymentCustomerEmail(link);
    if (!valid.ok) {
      failed += 1;
      console.warn("[invoice-reminder] invalid email", link.id, valid.reason);
      continue;
    }

    const claimed = await claimPaymentLinkReminder({
      paymentLinkId: link.id,
      dayKey,
      customerEmail: link.customerEmail,
    });
    if (!claimed) {
      skippedDuplicate += 1;
      continue;
    }

    try {
      const emailResult = await sendValidatedPaymentLinkReminder(link);
      if (emailResult.outcome !== "sent") {
        skippedDuplicate += 1;
        await releasePaymentLinkReminder(link.id, dayKey);
        continue;
      }
      sent += 1;
      sentLinks.push({
        id: link.id,
        invoiceNumber: link.invoiceNumber,
        customerEmail: link.customerEmail,
      });
      ownerRows.push({ link, ok: true });
    } catch (error) {
      failed += 1;
      await releasePaymentLinkReminder(link.id, dayKey);
      console.error("[invoice-reminder] send failed", link.id, error);
    }
  }

  if (!dryRun && sent > 0 && invoiceReminderOwnerSummary()) {
    const recipients = invoiceReminderOwnerRecipients();
    if (recipients.length > 0) {
      const base = publicSiteBase();
      const { bodyText, bodyHtml } = formatOwnerSummary(ownerRows, base);
      try {
        await sendEmail({
          to: recipients[0]!,
          bcc: recipients.length > 1 ? recipients.slice(1) : undefined,
          template: "invoice-reminder-owner-summary",
          version: "0.0.1",
          metadata: {
            brandSubtitle: "Payment reminders",
            sentCount: sent,
            dayKey,
            bodyText,
            bodyHtml,
            paymentLinksUrl: `${base}/admin/payment-links?bucket=sent&stale=${minDays}`,
          },
        });
      } catch (error) {
        console.error("[invoice-reminder] owner summary failed", error);
      }
    }
  }

  return {
    ok: true,
    enabled: true,
    dryRun,
    dayKey,
    eligible: eligible.length,
    sent,
    skippedDuplicate,
    failed,
    sentLinks,
  };
}