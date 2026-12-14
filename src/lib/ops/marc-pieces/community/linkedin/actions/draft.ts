import { marcDraftLinkedInReply } from "@/lib/ops/marc-linkedin";
import { LINKEDIN_PIECE_RULES } from "@/lib/ops/marc-pieces/community/linkedin/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const linkedInDraftAction = createMarcPieceAction({
  definition: {
    id: "linkedin_draft",
    name: "LinkedIn DM draft",
    description: "AI draft from cached inbox row; operator sends manually in browser.",
    category: "integrations",
    group: "linkedin",
    gate: "asks",
    intents: ["linkedin_draft"],
    implementation: { module: "slack-ops", intent: "linkedin_draft" },
    examples: ["draft linkedin reply to Alex"],
    requiresDatabase: true,
    env: [{ key: "OPENROUTER_API_KEY", label: "OpenRouter (AI draft)", required: false }],
    rules: [
      ...LINKEDIN_PIECE_RULES,
      "Queue linkedin reply on Approvals; operator pastes in linkedin.com/messaging.",
    ],
    parameters: [
      {
        name: "hint",
        type: "string",
        required: false,
        maxLength: 120,
        description: "Sender name or thread hint; empty uses latest thread on revision.",
      },
      {
        name: "revision",
        type: "string",
        required: false,
        maxLength: 500,
        description: "Operator edit instruction when pending linkedin_reply.",
      },
    ],
  },
  run: async ({ intent }) => {
    if (intent.type !== "linkedin_draft") {
      return { text: "Wrong intent for linkedin_draft.", asked: null };
    }
    const draft = await marcDraftLinkedInReply(intent.hint, intent.revision);
    return { text: draft.text, asked: draft.asked };
  },
});