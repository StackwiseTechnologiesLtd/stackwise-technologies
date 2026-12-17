import { sendEmail } from "@/lib/emails/sendEmail";
import { validateRecipientEmail } from "@/lib/growth/recipient-email";
import { hasDuplicateOutreachEmailSent } from "@/lib/outbound/outreach-dedupe";

function textToHtmlParagraphs(text: string): string {
  return text
    .split(/\n\n+/)
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export type OutreachSendOneResult =
  | { outcome: "sent" }
  | { outcome: "duplicate_skipped" }
  | { outcome: "invalid_email"; reason: string }
  | { outcome: "smtp_dev_log" }
  | { outcome: "failed"; message: string };

/** Validate recipient, dedupe, then SMTP — shared by immediate batch and approval send. */
export async function trySendGrowthOutreachEmail(input: {
  recipientEmail: string;
  recipientName: string | null;
  subjectLine: string;
  bodyText: string;
  excludeItemId?: string;
}): Promise<OutreachSendOneResult> {
  const email = input.recipientEmail.trim();
  const deliverable = await validateRecipientEmail(email);
  if (!deliverable.ok) {
    return { outcome: "invalid_email", reason: deliverable.reason ?? "Invalid email" };
  }

  if (
    await hasDuplicateOutreachEmailSent({
      recipientEmail: email,
      subjectLine: input.subjectLine,
      bodyText: input.bodyText,
      excludeItemId: input.excludeItemId,
    })
  ) {
    return { outcome: "duplicate_skipped" };
  }

  try {
    const bodyText = input.bodyText;
    const result = await sendEmail({
      to: email,
      template: "growth-outreach",
      version: "0.0.1",
      metadata: {
        brandSubtitle: "Engineering that delivers",
        displayName: (input.recipientName ?? "there").split(/\s+/)[0] || "there",
        subjectLine: input.subjectLine,
        bodyText,
        bodyHtml: textToHtmlParagraphs(bodyText),
      },
    });
    if (result) return { outcome: "sent" };
    return { outcome: "smtp_dev_log" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Outreach failed";
    return { outcome: "failed", message };
  }
}