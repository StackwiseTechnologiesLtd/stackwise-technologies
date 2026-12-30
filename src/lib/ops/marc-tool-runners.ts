import {
  assembleMarcPieces,
  loadMarcPieceDynamicActions,
} from "@/lib/ops/marc-pieces/assemble";
import { MARC_COMMUNITY_PIECES } from "@/lib/ops/marc-pieces/community";
import type { MarcReply } from "@/lib/ops/marc-reply";
import { validateMarcToolArguments } from "@/lib/ops/marc-tool-contracts";
import { runMarcRegistryAction, type MarcToolRunContext } from "@/lib/ops/marc-tool-runner";
import { LEGACY_MARC_TOOL_DEFINITIONS } from "@/lib/ops/marc-tool-registry-legacy";
import { LEGACY_MARC_TOOL_RUNNERS } from "@/lib/ops/marc-tool-runners-legacy";

const assembled = assembleMarcPieces(
  MARC_COMMUNITY_PIECES,
  LEGACY_MARC_TOOL_DEFINITIONS,
  LEGACY_MARC_TOOL_RUNNERS,
);

export const MARC_TOOL_RUNNERS = assembled.runners;

/**
 * Extension tools (`ext_*`) are catalogued at runtime by a remote host, so
 * they are resolved from the dynamic catalog rather than the static registry.
 * Arguments are validated against the catalogued schema before the run.
 */
async function executeMarcExtensionTool(
  ctx: MarcToolRunContext,
): Promise<MarcReply> {
  const dynamic = await loadMarcPieceDynamicActions(MARC_COMMUNITY_PIECES);
  const action = dynamic.find((row) => row.definition.id === ctx.toolActionId);
  if (!action) {
    const known = dynamic.map((row) => row.definition.id);
    return {
      text:
        `Unknown extension tool \`${ctx.toolActionId}\`.` +
        (known.length
          ? ` Available: ${known.join(", ")}.`
          : " No extension tools are configured (set MARC_EXTENSION_API_BASE and MARC_EXTENSION_API_KEY)."),
      asked: null,
    };
  }
  const args = ctx.arguments ?? {};
  const check = validateMarcToolArguments(action.definition, args);
  if (!check.ok) {
    return {
      text: `Invalid tool arguments. ${check.issues.map((i) => `${i.field}: ${i.message}`).join("; ")}`,
      asked: null,
    };
  }
  return action.run(ctx);
}

export async function executeMarcRegistryTool(ctx: MarcToolRunContext): Promise<MarcReply | null> {
  if (ctx.toolActionId?.startsWith("ext_")) {
    return executeMarcExtensionTool(ctx);
  }
  return runMarcRegistryAction(ctx, MARC_TOOL_RUNNERS);
}
