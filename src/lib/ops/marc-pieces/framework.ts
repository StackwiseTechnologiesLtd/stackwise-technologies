import type { MarcEnvRequirement, MarcToolDefinition } from "@/lib/ops/marc-tool-definition";
import type { MarcReply } from "@/lib/ops/marc-reply";
import type { MarcToolRunner } from "@/lib/ops/marc-tool-runner";

/** Auth model (maps to Activepieces `PieceAuth`, CMND connection). */
export type MarcPieceAuth =
  | {
      type: "env";
      displayName: string;
      description?: string;
      keys: readonly MarcEnvRequirement[];
    }
  | {
      type: "remote";
      displayName: string;
      description?: string;
      apiBaseUrlEnv: string;
      apiKeyEnv: string;
      toolsPath?: string;
      runPath?: string;
      apiKeyHeader?: string;
    };

/**
 * One action on a piece (Activepieces `createAction` + CMND tool).
 * `definition.id` is the global Marc action id (`calcom_status`, …).
 */
export type MarcPieceAction = {
  definition: MarcToolDefinition;
  run: MarcToolRunner;
};

/**
 * Third-party bundle (Activepieces `createPiece` / CMND community folder).
 * Add folders under `marc-pieces/community/` and register in `community/index.ts`.
 */
export type MarcPiece = {
  id: string;
  displayName: string;
  description?: string;
  logoUrl?: string;
  authors?: readonly string[];
  minimumSupportedRelease?: string;
  auth: MarcPieceAuth;
  /** Static actions shipped in-repo. */
  actions: readonly MarcPieceAction[];
  /**
   * CMND `getAsyncActions` — optional remote catalog (see `cmnd-extension` piece).
   * Loaded separately via `loadMarcPieceDynamicActions`.
   */
  loadActions?: () => Promise<readonly MarcPieceAction[]>;
  /** CMND `runAsyncAction` for tools returned from `loadActions`. */
  runRemoteAction?: (
    actionName: string,
    props: Record<string, unknown>,
  ) => Promise<MarcReply>;
};

export function createMarcPiece(piece: MarcPiece): MarcPiece {
  return piece;
}

export function createMarcPieceAction(action: MarcPieceAction): MarcPieceAction {
  return action;
}