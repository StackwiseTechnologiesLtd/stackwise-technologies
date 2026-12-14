import { getContractEngagementById } from "@/lib/db/contracts";
import { getLinkedInReplyDraftById } from "@/lib/growth/linkedin-inbox-repository";
import { validateRecipientEmail } from "@/lib/growth/recipient-email";
import type { OperatorApproval } from "@/lib/ops/approvals";
import type { OutboundGuardResult } from "@/lib/outbound/message-guards";

export function assertApprovalExecuteAllowed(approval: OperatorApproval): void {
  if (approval.status !== "running") {
    throw new Error(
      `Approval is ${approval.status}, not runnable. Open /admin/approvals if you need a fresh request.`,
    );
  }
}

export async function guardContractSendApproval(
  contractId: string,
): Promise<OutboundGuardResult> {
  const engagement = await getContractEngagementById(contractId);
  if (!engagement) return { ok: false, reason: "contract_not_found" };
  if (engagement.status === "SENT" || engagement.sentAt) {
    return { ok: false, reason: "already_sent" };
  }
  if (engagement.status !== "PENDING_REVIEW" && engagement.status !== "FEEDBACK_RECEIVED") {
    return { ok: false, reason: "contract_not_ready" };
  }
  const email = engagement.customerEmail?.trim() ?? "";
  const check = await validateRecipientEmail(email);
  if (check.ok) return { ok: true };
  return { ok: false, reason: check.reason ?? "invalid_email" };
}

export async function guardLinkedInReplyApproval(input: {
  draftId: string;
  approvalId: string;
}): Promise<
  | { ok: true; alreadyApproved: boolean }
  | { ok: false; reason: string }
> {
  const draft = await getLinkedInReplyDraftById(input.draftId);
  if (!draft) return { ok: false, reason: "draft_missing" };
  if (!draft.bodyText.trim()) return { ok: false, reason: "empty_body" };
  if (draft.status === "approved") {
    return { ok: true, alreadyApproved: true };
  }
  if (draft.status !== "awaiting_approval") {
    return { ok: false, reason: "draft_not_awaiting_approval" };
  }
  if (draft.approvalId && draft.approvalId !== input.approvalId) {
    return { ok: false, reason: "draft_bound_to_other_approval" };
  }
  return { ok: true, alreadyApproved: false };
}