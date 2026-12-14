import { formatMarcLinkedInStatus } from "@/lib/ops/marc-linkedin";
import { LINKEDIN_PIECE_RULES } from "@/lib/ops/marc-pieces/community/linkedin/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const linkedInStatusAction = createMarcPieceAction({
  definition: {
    id: "linkedin_status",
    name: "LinkedIn session status",
    description: "Growth Connect session health (browser cookies in Neon, not API tokens).",
    category: "integrations",
    group: "linkedin",
    gate: "reads",
    intents: ["linkedin_status"],
    implementation: { module: "slack-ops", intent: "linkedin_status" },
    examples: ["linkedin status"],
    requiresDatabase: true,
    env: [{ key: "DATABASE_URL", label: "Neon", required: true }],
    rules: [...LINKEDIN_PIECE_RULES, "Session read only."],
    parameters: [],
  },
  run: async () => ({
    text: await formatMarcLinkedInStatus(),
    asked: null,
  }),
});