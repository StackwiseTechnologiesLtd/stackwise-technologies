import { marcSyncLinkedInInbox } from "@/lib/ops/marc-linkedin";
import { LINKEDIN_PIECE_RULES } from "@/lib/ops/marc-pieces/community/linkedin/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const linkedInInboxSyncAction = createMarcPieceAction({
  definition: {
    id: "linkedin_inbox_sync",
    name: "LinkedIn inbox sync",
    description: "Playwright DOM pull into Neon (browser automation, not LinkedIn API).",
    category: "integrations",
    group: "linkedin",
    gate: "reads",
    intents: ["linkedin_sync"],
    implementation: { module: "slack-ops", intent: "linkedin_sync" },
    examples: ["sync linkedin inbox"],
    runtime: "local_only",
    requiresDatabase: true,
    env: [{ key: "DATABASE_URL", label: "Neon", required: true }],
    rules: [
      ...LINKEDIN_PIECE_RULES,
      "Default: npm run growth:linkedin-inbox on Mac, not production Worker.",
      "Production only when GROWTH_LINKEDIN_SYNC=1.",
    ],
    parameters: [],
  },
  run: async () => ({
    text: await marcSyncLinkedInInbox(),
    asked: null,
  }),
});