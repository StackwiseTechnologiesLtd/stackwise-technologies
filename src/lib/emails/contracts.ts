import { contractDocumentKindLabel } from "@/lib/contracts/types";
import type { ContractEngagement } from "@/lib/contracts/types";
import {
  contractAdminReviewUrl,
  contractClientUrl,
} from "@/lib/contracts/urls";
import { parseNotifyEmails } from "@/lib/emails/deliveryConfig";
import { sendEmail } from "@/lib/emails/sendEmail";
import { requestOperatorApproval } from "@/lib/ops/approvals";

const VERSION = "0.0.1";

export async function sendContractAdminReviewEmail(
  engagement: ContractEngagement,
): Promise<void> {
  const reviewUrl = contractAdminReviewUrl(engagement);
  const kind = contractDocumentKindLabel(engagement.documentKind);
  const excerpt = engagement.bodyMarkdown.replace(/\s+/g, " ").trim().slice(0, 500);

  try {
    await requestOperatorApproval({
      kind: "contract_send",
      resourceKey: engagement.id,
      title: `Send ${engagement.reference} to ${engagement.customerName}`,
      summary: [
        `AI drafted a ${kind} for ${engagement.customerName} (${engagement.customerEmail}).`,
        `Title: ${engagement.title}`,
        "Approving sends this draft to the client.",
        `Edit first: ${reviewUrl}`,
        excerpt ? `Excerpt: ${excerpt}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      payload: { contractId: engagement.id },
    });
    return;
  } catch (error) {
    console.error("[contracts] approval request failed; sending review link", error);
  }

  const adminEmails = parseNotifyEmails();
  if (!adminEmails.length) {
    console.info("[contracts] no ADMIN_NOTIFY_EMAILS — skip admin review email");
    return;
  }

  await sendEmail({
    to: adminEmails[0]!,
    bcc: adminEmails.length > 1 ? adminEmails.slice(1) : undefined,
    template: "contract-admin-review",
    version: VERSION,
    metadata: {
      brandSubtitle: "Agreements",
      headline: `Review draft ${engagement.reference}`,
      body: `AI drafted a ${kind} for ${engagement.customerName} (${engagement.customerEmail}). Review the text, edit if needed, then approve and send to the client.`,
      customerName: engagement.customerName,
      reference: engagement.reference,
      documentTitle: engagement.title,
      reviewUrl,
    },
  });
}

/** Low-level SMTP — use `sendValidatedContractToClient` from `@/lib/contracts/contract-client-send`. */
export async function sendContractClientEmail(
  engagement: ContractEngagement,
): Promise<void> {
  const contractUrl = contractClientUrl(engagement);

  await sendEmail({
    to: engagement.customerEmail,
    template: "contract-client",
    version: VERSION,
    metadata: {
      brandSubtitle: "Agreements",
      headline: engagement.title,
      body: `Hi ${engagement.customerName}, please review your agreement with Stackwise. Use the link below to read the document and share any comments or requested changes.`,
      customerName: engagement.customerName,
      reference: engagement.reference,
      contractUrl,
      ctaLabel: "Review agreement",
    },
  });
}

export async function sendContractAcceptedNotifyEmail(
  engagement: ContractEngagement,
): Promise<void> {
  const adminEmails = parseNotifyEmails();
  if (!adminEmails.length) return;

  const reviewUrl = contractAdminReviewUrl(engagement);

  await sendEmail({
    to: adminEmails[0]!,
    bcc: adminEmails.length > 1 ? adminEmails.slice(1) : undefined,
    template: "contract-accepted",
    version: VERSION,
    metadata: {
      brandSubtitle: "Agreements",
      headline: `${engagement.reference} accepted`,
      body: `${engagement.acceptedByName ?? engagement.customerName} accepted the agreement. You can start delivery tracking and send invoices from the admin engagement page.`,
      customerName: engagement.customerName,
      reference: engagement.reference,
      reviewUrl,
    },
  });
}

export async function sendContractFeedbackNotifyEmail(
  engagement: ContractEngagement,
): Promise<void> {
  const adminEmails = parseNotifyEmails();
  if (!adminEmails.length) return;

  const reviewUrl = contractAdminReviewUrl(engagement);

  await sendEmail({
    to: adminEmails[0]!,
    bcc: adminEmails.length > 1 ? adminEmails.slice(1) : undefined,
    template: "contract-feedback",
    version: VERSION,
    metadata: {
      brandSubtitle: "Agreements",
      headline: `Feedback on ${engagement.reference}`,
      body: `${engagement.customerName} left feedback on the agreement. Open the admin review page to read it and send an updated version when ready.`,
      customerName: engagement.customerName,
      reference: engagement.reference,
      feedbackPreview: engagement.clientFeedback?.slice(0, 500) ?? "",
      reviewUrl,
    },
  });
}
