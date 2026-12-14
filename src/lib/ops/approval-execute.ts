import { approveAndSendContractToClient } from "@/lib/contracts/actions";
import { updateLinkedInReplyDraft } from "@/lib/growth/linkedin-inbox-repository";
import { sendAwaitingOutreach } from "@/lib/growth/outreach-run";
import type { OperatorApproval } from "@/lib/ops/approvals";

export async function executeApprovedAction(approval: OperatorApproval): Promise<string> {
  if (approval.kind === "contract_send") {
    const id = String(approval.payload.contractId ?? "");
    if (!id) throw new Error("Missing contract");
    const engagement = await approveAndSendContractToClient(id);
    return `Sent ${engagement.reference} to ${engagement.customerEmail}`;
  }

  if (approval.kind === "outreach_send") {
    const runId = String(approval.payload.runId ?? "");
    if (!runId) throw new Error("Missing outreach run");
    const result = await sendAwaitingOutreach(runId);
    return `Sent ${result.sent}. Failed ${result.failed}. Logged without SMTP ${result.logged}.`;
  }

  if (approval.kind === "linkedin_reply") {
    const draftId = String(approval.payload.draftId ?? "");
    if (!draftId) throw new Error("Missing LinkedIn draft");
    await updateLinkedInReplyDraft(draftId, { status: "approved" });
    const threadUrl = String(approval.payload.threadUrl ?? "").trim();
    if (threadUrl) {
      return `Approved — paste the message into LinkedIn (${threadUrl}). Auto-send is not enabled yet.`;
    }
    return "Approved — paste the message into the LinkedIn thread. Auto-send is not enabled yet.";
  }

  throw new Error(`Unknown approval kind: ${approval.kind}`);
}
