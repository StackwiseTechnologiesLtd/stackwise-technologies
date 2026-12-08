import { approveAndSendContractToClient } from "@/lib/contracts/actions";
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

  throw new Error(`Unknown approval kind: ${approval.kind}`);
}
