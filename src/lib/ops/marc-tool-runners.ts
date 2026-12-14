import { assembleMarcPieces } from "@/lib/ops/marc-pieces/assemble";
import { MARC_COMMUNITY_PIECES } from "@/lib/ops/marc-pieces/community";
import type { MarcReply } from "@/lib/ops/marc-reply";
import { runMarcRegistryAction, type MarcToolRunContext } from "@/lib/ops/marc-tool-runner";
import { LEGACY_MARC_TOOL_DEFINITIONS } from "@/lib/ops/marc-tool-registry-legacy";
import { LEGACY_MARC_TOOL_RUNNERS } from "@/lib/ops/marc-tool-runners-legacy";
import { runMarcExtensionTool } from "@/lib/ops/marc-pieces/community/cmnd-extension";

const assembled = assembleMarcPieces(
  MARC_COMMUNITY_PIECES,
  LEGACY_MARC_TOOL_DEFINITIONS,
  LEGACY_MARC_TOOL_RUNNERS,
);

export const MARC_TOOL_RUNNERS = assembled.runners;

export async function executeMarcRegistryTool(ctx: MarcToolRunContext): Promise<MarcReply | null> {
  if (ctx.toolActionId?.startsWith("ext_")) {
    const remoteName = ctx.toolActionId.slice(4);
    return runMarcExtensionTool(remoteName, {});
  }
  return runMarcRegistryAction(ctx, MARC_TOOL_RUNNERS);
}