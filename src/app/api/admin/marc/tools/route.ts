import { getAdminSession } from "@/lib/auth/session";
import { listMarcToolCatalog } from "@/lib/ops/marc-tool-contracts";
import { MARC_INTEGRATION_GROUPS } from "@/lib/ops/marc-tool-registry";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Machine-readable Marc tool registry (build integrations / manual testing). */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    schema: "marc-tool-registry/v1",
    groups: MARC_INTEGRATION_GROUPS,
    actions: listMarcToolCatalog(),
  });
}