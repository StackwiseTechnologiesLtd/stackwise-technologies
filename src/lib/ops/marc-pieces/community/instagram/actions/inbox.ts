import { INSTAGRAM_PIECE_RULES } from "@/lib/ops/marc-pieces/community/instagram/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";
import { formatMarcInstagramInboxSummary } from "@/lib/ops/instagram-marc-summary";

export const instagramInboxAction = createMarcPieceAction({
  definition: {
    id: "instagram_inbox",
    name: "Instagram inbox summary",
    description: "Recent campaign DM threads from Neon (no live Graph poll).",
    category: "integrations",
    group: "instagram",
    gate: "reads",
    intents: ["instagram_inbox"],
    implementation: { module: "slack-ops", intent: "instagram_inbox" },
    examples: ["instagram inbox", "ig dms"],
    requiresDatabase: true,
    env: [{ key: "DATABASE_URL", label: "Neon", required: true }],
    rules: [...INSTAGRAM_PIECE_RULES],
    parameters: [],
  },
  run: async () => ({
    text: await formatMarcInstagramInboxSummary(),
    asked: null,
  }),
});