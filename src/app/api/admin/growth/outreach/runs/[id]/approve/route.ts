import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { sendAwaitingOutreach } from "@/lib/growth/outreach-run";
import { executeApprovedAction } from "@/lib/ops/approval-execute";
import {
  claimApprovalById,
  finishApproval,
  getPendingApprovalForResource,
} from "@/lib/ops/approvals";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const pending = await getPendingApprovalForResource("outreach_send", id);

  try {
    if (!pending) {
      const result = await sendAwaitingOutreach(id);
      return NextResponse.json(result);
    }

    const claimed = await claimApprovalById(pending.id, "approve", "link");
    if (claimed.outcome !== "ready") {
      return NextResponse.json(
        { error: "This send was already decided." },
        { status: 409 },
      );
    }

    try {
      const detail = await executeApprovedAction(claimed.approval);
      await finishApproval(claimed.approval.id, { ok: true, detail });
      return NextResponse.json({ detail });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Send failed";
      await finishApproval(claimed.approval.id, { ok: false, error: message });
      return NextResponse.json({ error: message }, { status: 500 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Send failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
