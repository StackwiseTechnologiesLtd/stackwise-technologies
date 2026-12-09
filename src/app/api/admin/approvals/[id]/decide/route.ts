import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { holdAwaitingOutreach } from "@/lib/growth/outreach-run";
import { executeApprovedAction } from "@/lib/ops/approval-execute";
import {
  claimApprovalById,
  finishApproval,
  getApprovalById,
} from "@/lib/ops/approvals";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  let body: { decision?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "JSON body required" }, { status: 400 });
  }
  if (body.decision !== "approve" && body.decision !== "deny") {
    return NextResponse.json({ error: "Decision must be approve or deny" }, { status: 400 });
  }

  const current = await getApprovalById(id);
  if (!current) {
    return NextResponse.json({ error: "Approval not found" }, { status: 404 });
  }

  const claimed = await claimApprovalById(id, body.decision, "link");
  if (claimed.outcome === "missing") {
    return NextResponse.json({ error: "Approval not found" }, { status: 404 });
  }
  if (claimed.outcome === "done") {
    return NextResponse.json(
      { error: "This request was already decided.", status: claimed.approval.status },
      { status: 409 },
    );
  }

  if (body.decision === "deny") {
    if (current.kind === "outreach_send") {
      await holdAwaitingOutreach(current.resourceKey);
    }
    return NextResponse.json({ status: "denied" });
  }

  try {
    const detail = await executeApprovedAction(claimed.approval);
    await finishApproval(claimed.approval.id, { ok: true, detail });
    return NextResponse.json({ status: "approved", detail });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Approval failed";
    await finishApproval(claimed.approval.id, { ok: false, error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
