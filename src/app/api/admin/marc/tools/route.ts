import { getAdminSession } from "@/lib/auth/session";
import { listMarcToolCatalog } from "@/lib/ops/marc-tool-contracts";
import { loadMarcPieceDynamicActions } from "@/lib/ops/marc-pieces/assemble";
import { MARC_COMMUNITY_PIECES } from "@/lib/ops/marc-pieces/community";
import { listMarcLlmFunctionDefinitions } from "@/lib/ops/marc-tool-invoke";
import { marcToolDefinitionToCatalog } from "@/lib/ops/marc-tool-definition";
import { MARC_COMMUNITY_PIECE_IDS, MARC_INTEGRATION_GROUPS } from "@/lib/ops/marc-tool-registry";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Machine-readable Marc tool registry (build integrations / manual testing). */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dynamic = await loadMarcPieceDynamicActions(MARC_COMMUNITY_PIECES);

  return NextResponse.json({
    schema: "marc-tool-registry/v1",
    piecesDir: "src/lib/ops/marc-pieces/community",
    registryFile: "src/lib/ops/marc-tool-registry.ts",
    runnersFile: "src/lib/ops/marc-tool-runners.ts",
    communityPieceIds: MARC_COMMUNITY_PIECE_IDS,
    invoke: {
      toolPath: "POST /api/admin/marc/tools/invoke",
      chatText: 'tool:calcom_status or {"name":"calcom_status","arguments":{}}',
      marcBody: '{ "tool": "calcom_status", "arguments": {} }',
    },
    groups: MARC_INTEGRATION_GROUPS,
    actions: listMarcToolCatalog(),
    extensionActions: dynamic.map((row) => marcToolDefinitionToCatalog(row.definition)),
    functions: listMarcLlmFunctionDefinitions(),
  });
}