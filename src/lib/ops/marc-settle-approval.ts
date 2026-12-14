import { executeApprovedAction } from "@/lib/ops/approval-execute";
import {
  claimApprovalById,
  finishApproval,
  type OperatorApproval,
} from "@/lib/ops/approvals";
import type { MarcReply } from "@/lib/ops/marc-reply";

export async function settleMarcApproval(
  approval: OperatorApproval,
  decision: "approve" | "deny",
  via: "slack" | "admin" | "link" = "slack",
): Promise<MarcReply> {
  const claimed = await claimApprovalById(approval.id, decision, via === "admin" ? "link" : via);
  if (claimed.outcome === "missing") {
    return { text: "I couldn't find that one anymore.", asked: null };
  }
  if (claimed.outcome === "done") {
    if (claimed.approval.status === "denied") {
      return { text: `Held. *${claimed.approval.title}* is not going out.`, asked: null };
    }
    return {
      text: `That's already ${claimed.approval.status}. *${claimed.approval.title}*`,
      asked: null,
    };
  }
  try {
    const detail = await executeApprovedAction(claimed.approval);
    try {
      await finishApproval(claimed.approval.id, { ok: true, detail });
    } catch (error) {
      console.error("[marc] could not record approval", error);
    }
    return { text: `Done. ${detail}`, asked: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : "That send failed";
    try {
      await finishApproval(claimed.approval.id, { ok: false, error: message });
    } catch (finishError) {
      console.error("[marc] could not record failure", finishError);
    }
    return {
      text: `I tried *${claimed.approval.title}* and it failed. ${message}`,
      asked: null,
    };
  }
}