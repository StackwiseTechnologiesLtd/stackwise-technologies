/**
 * Assembled Marc tool catalog: `marc-pieces/community/*` overrides legacy rows with the same `id`.
 */
import { assembleMarcPieces } from "@/lib/ops/marc-pieces/assemble";
import { MARC_COMMUNITY_PIECES } from "@/lib/ops/marc-pieces/community";
import type { MarcToolDefinition } from "@/lib/ops/marc-tool-definition";
import {
  LEGACY_MARC_TOOL_DEFINITIONS,
  MARC_INTEGRATION_GROUPS,
} from "@/lib/ops/marc-tool-registry-legacy";
import { LEGACY_MARC_TOOL_RUNNERS } from "@/lib/ops/marc-tool-runners-legacy";

export { MARC_INTEGRATION_GROUPS } from "@/lib/ops/marc-tool-registry-legacy";

const assembled = assembleMarcPieces(
  MARC_COMMUNITY_PIECES,
  LEGACY_MARC_TOOL_DEFINITIONS,
  LEGACY_MARC_TOOL_RUNNERS,
);

export const MARC_TOOL_REGISTRY: MarcToolDefinition[] = assembled.definitions;
export const MARC_COMMUNITY_PIECE_IDS = assembled.pieceIds;

const BY_ID = new Map(MARC_TOOL_REGISTRY.map((row) => [row.id, row]));

export function marcToolById(id: string): MarcToolDefinition | undefined {
  return BY_ID.get(id);
}

export function marcToolsByGroup(groupId: string): MarcToolDefinition[] {
  return MARC_TOOL_REGISTRY.filter((row) => row.group === groupId);
}