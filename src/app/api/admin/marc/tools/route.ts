import { getAdminSession } from "@/lib/auth/session";
import { listMarcToolCatalog } from "@/lib/ops/marc-tool-contracts";
import { listMarcLlmFunctionDefinitions } from "@/lib/ops/marc-tool-invoke";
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
    registryFile: "src/lib/ops/marc-tool-registry.ts",
    runnersFile: "src/lib/ops/marc-tool-runners.ts",
    invoke: {
      toolPath: "POST /api/admin/marc/tools/invoke",
      chatText: 'tool:calcom_status or {"name":"calcom_status","arguments":{}}',
      marcBody: '{ "tool": "calcom_status", "arguments": {} }',
    },
    groups: MARC_INTEGRATION_GROUPS,
    actions: listMarcToolCatalog(),
    functions: listMarcLlmFunctionDefinitions(),
  });
}