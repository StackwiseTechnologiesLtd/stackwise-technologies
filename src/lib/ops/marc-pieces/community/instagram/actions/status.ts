import {
  INSTAGRAM_PIECE_RULES,
} from "@/lib/ops/marc-pieces/community/instagram/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";
import { formatMarcInstagramStatus } from "@/lib/ops/instagram-marc-summary";

export const instagramStatusAction = createMarcPieceAction({
  definition: {
    id: "instagram_status",
    name: "Instagram connection health",
    description: "Delivery health, failed sends (24h), last successful send.",
    category: "integrations",
    group: "instagram",
    gate: "reads",
    intents: ["instagram_status"],
    implementation: { module: "slack-ops", intent: "instagram_status" },
    examples: ["instagram status", "instagram delivery status"],
    requiresDatabase: true,
    env: [{ key: "DATABASE_URL", label: "Neon", required: true }],
    rules: [...INSTAGRAM_PIECE_RULES],
    parameters: [],
  },
  run: async () => ({
    text: await formatMarcInstagramStatus(),
    asked: null,
  }),
});