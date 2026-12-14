import { formatMarcLinkedInInbox } from "@/lib/ops/marc-linkedin";
import { LINKEDIN_PIECE_RULES } from "@/lib/ops/marc-pieces/community/linkedin/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const linkedInInboxAction = createMarcPieceAction({
  definition: {
    id: "linkedin_inbox",
    name: "LinkedIn inbox summary",
    description: "Summarize Playwright-synced DMs/notifications from Neon (not live API poll).",
    category: "integrations",
    group: "linkedin",
    gate: "reads",
    intents: ["linkedin_inbox"],
    implementation: { module: "slack-ops", intent: "linkedin_inbox" },
    examples: ["linkedin inbox", "linkedin messages"],
    requiresDatabase: true,
    env: [{ key: "DATABASE_URL", label: "Neon", required: true }],
    rules: [...LINKEDIN_PIECE_RULES],
    parameters: [],
  },
  run: async () => ({
    text: await formatMarcLinkedInInbox(),
    asked: null,
  }),
});