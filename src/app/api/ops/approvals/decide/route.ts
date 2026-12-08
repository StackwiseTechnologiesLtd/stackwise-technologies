import { NextResponse } from "next/server";
import { executeApprovedAction } from "@/lib/ops/approval-execute";
import { claimApprovalDecision, finishApproval, getApprovalByToken } from "@/lib/ops/approvals";

export const dynamic = "force-dynamic";

function viaFrom(value: FormDataEntryValue | null): "email" | "slack" | "link" {
  if (value === "email" || value === "slack") return value;
  return "link";
}

export async function POST(request: Request) {
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const decision = form.get("decision");
  const back = new URL(`/approve/${token}`, request.url);

  if (decision !== "approve" && decision !== "deny") {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
  }

  const claimed = await claimApprovalDecision(token, decision, viaFrom(form.get("via")));
  if (claimed.outcome === "missing") {
    return NextResponse.redirect(back, 303);
  }

  if (claimed.outcome === "ready") {
    try {
      const detail = await executeApprovedAction(claimed.approval);
      try {
        await finishApproval(claimed.approval.id, { ok: true, detail });
      } catch (error) {
        console.error("[approvals] could not record success", error);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Approval action failed";
      try {
        await finishApproval(claimed.approval.id, { ok: false, error: message });
      } catch (finishError) {
        console.error("[approvals] could not record failure", finishError);
      }
    }
  }

  const latest = await getApprovalByToken(token);
  if (latest?.status) back.searchParams.set("status", latest.status);
  return NextResponse.redirect(back, 303);
}
