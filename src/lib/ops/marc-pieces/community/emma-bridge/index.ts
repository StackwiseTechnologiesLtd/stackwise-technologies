import { createMarcPiece } from "@/lib/ops/marc-pieces/framework";
import { askEmmaAction } from "@/lib/ops/marc-pieces/community/emma-bridge/actions/ask-emma";
import { emmaStatusAction } from "@/lib/ops/marc-pieces/community/emma-bridge/actions/emma-status";

/**
 * Emma bridge piece: async queue to Emma, the separate Muse agent.
 * Design: docs/ops/EMMA_BRIDGE_DESIGN.md. The shared signing secret lives
 * in the credentials store (provider emma-bridge, kind custom), not env;
 * EMMA_BRIDGE_SECRET is only the migration-period fallback.
 */
export const initEmmaBridgePiece = () =>
  createMarcPiece({
    id: "emma-bridge",
    displayName: "Emma bridge",
    description:
      "Ask Emma (separate Muse agent) for deep/long work from Marc admin chat; reply lands in the conversation.",
    authors: ["stackwise"],
    minimumSupportedRelease: "0.2.0",
    auth: {
      type: "env",
      displayName: "Emma bridge signing secret (credentials store)",
      keys: [
        {
          key: "EMMA_BRIDGE_SECRET",
          label: "Fallback only; store provider emma-bridge in Admin → Integrations",
          required: false,
        },
      ],
    },
    actions: [askEmmaAction, emmaStatusAction],
  });

export const emmaBridgePiece = initEmmaBridgePiece();
