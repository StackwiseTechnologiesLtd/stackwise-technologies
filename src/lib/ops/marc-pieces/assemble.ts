import type { MarcToolDefinition } from "@/lib/ops/marc-tool-definition";
import type { MarcToolRunnerMap } from "@/lib/ops/marc-tool-runner";
import type { MarcPiece, MarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export type AssembledMarcPieces = {
  definitions: MarcToolDefinition[];
  runners: MarcToolRunnerMap;
  pieceIds: readonly string[];
};

function withPieceGroup(action: MarcPieceAction, pieceId: string): MarcToolDefinition {
  return {
    ...action.definition,
    group: action.definition.group || pieceId,
  };
}

/** Merge in-repo pieces over legacy definitions/runners (same `id` → piece wins). */
export function assembleMarcPieces(
  pieces: readonly MarcPiece[],
  legacyDefinitions: readonly MarcToolDefinition[],
  legacyRunners: MarcToolRunnerMap,
): AssembledMarcPieces {
  const definitions: MarcToolDefinition[] = [];
  const runners: MarcToolRunnerMap = { ...legacyRunners };
  const pieceIds: string[] = [];

  for (const piece of pieces) {
    pieceIds.push(piece.id);
    for (const action of piece.actions) {
      const def = withPieceGroup(action, piece.id);
      definitions.push(def);
      runners[def.id] = action.run;
    }
  }

  const pieceActionIds = new Set(definitions.map((row) => row.id));
  for (const legacy of legacyDefinitions) {
    if (!pieceActionIds.has(legacy.id)) {
      definitions.push(legacy);
    }
  }

  return { definitions, runners, pieceIds };
}

export async function loadMarcPieceDynamicActions(
  pieces: readonly MarcPiece[],
): Promise<MarcPieceAction[]> {
  const out: MarcPieceAction[] = [];
  for (const piece of pieces) {
    if (!piece.loadActions) continue;
    try {
      const loaded = await piece.loadActions();
      for (const action of loaded) {
        out.push({
          definition: withPieceGroup(action, piece.id),
          run: action.run,
        });
      }
    } catch (error) {
      console.error(`[marc-pieces] loadActions failed for ${piece.id}`, error);
    }
  }
  return out;
}