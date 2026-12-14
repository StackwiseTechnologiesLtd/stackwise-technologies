import { approveAndSendContractToClient } from "@/lib/contracts/actions";
import { getContractEngagementById } from "@/lib/db/contracts";
import { approveLinkedInReplyDraftOnce } from "@/lib/growth/linkedin-inbox-repository";
import { sendAwaitingOutreach } from "@/lib/growth/outreach-run";
import type { OperatorApproval } from "@/lib/ops/approvals";
import {
  assertApprovalExecuteAllowed,
  guardContractSendApproval,
  guardLinkedInReplyApproval,
} from "@/lib/ops/approval-send-guards";

export async function executeApprovedAction(approval: OperatorApproval): Promise<string> {
  assertApprovalExecuteAllowed(approval);

  if (approval.kind === "contract_send") {
    const id = String(approval.payload.contractId ?? approval.resourceKey ?? "");
    if (!id) throw new Error("Missing contract");
    const guard = await guardContractSendApproval(id);
    if (!guard.ok) {
      if (guard.reason === "already_sent") {
        const engagement = await getContractEngagementById(id);
        return engagement
          ? `Already sent ${engagement.reference} to ${engagement.customerEmail}.`
          : "Contract was already sent.";
      }
      throw new Error(`Invalid contract recipient: ${guard.reason}`);
    }
    const engagement = await approveAndSendContractToClient(id);
    return `Sent ${engagement.reference} to ${engagement.customerEmail}`;
  }

  if (approval.kind === "outreach_send") {
    const runId = String(approval.payload.runId ?? approval.resourceKey ?? "");
    if (!runId) throw new Error("Missing outreach run");
    if (runId !== approval.resourceKey) {
      throw new Error("Outreach run does not match approval resource");
    }
    const result = await sendAwaitingOutreach(runId);
    return `Sent ${result.sent}. Failed ${result.failed}. Skipped duplicate ${result.skippedDuplicate}. Logged without SMTP ${result.logged}.`;
  }

  if (approval.kind === "linkedin_reply") {
    const draftId = String(approval.payload.draftId ?? "");
    if (!draftId) throw new Error("Missing LinkedIn draft");
    const guard = await guardLinkedInReplyApproval({
      draftId,
      approvalId: approval.id,
    });
    if (!guard.ok) {
      throw new Error(`LinkedIn draft not ready: ${guard.reason}`);
    }
    if (!guard.alreadyApproved) {
      const claimed = await approveLinkedInReplyDraftOnce(draftId, approval.id);
      if (claimed === "not_claimable") {
        throw new Error("LinkedIn draft could not be approved (status changed)");
      }
    }
    const threadUrl = String(approval.payload.threadUrl ?? "").trim();
    if (threadUrl) {
      return `Approved — paste the message into LinkedIn (${threadUrl}). Auto-send is not enabled yet.`;
    }
    return "Approved — paste the message into LinkedIn. Auto-send is not enabled yet.";
  }

  throw new Error(`Unknown approval kind: ${approval.kind}`);
}
