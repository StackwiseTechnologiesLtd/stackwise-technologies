import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { listOperatorApprovals } from "@/lib/ops/approvals";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const approvals = await listOperatorApprovals(40);
  return NextResponse.json({ approvals });
}
