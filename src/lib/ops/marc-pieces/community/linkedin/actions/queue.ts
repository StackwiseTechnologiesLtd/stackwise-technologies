import { marcQueueLinkedInReplyApproval } from "@/lib/ops/marc-linkedin";
import { LINKEDIN_PIECE_RULES } from "@/lib/ops/marc-pieces/community/linkedin/auth";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const linkedInQueueAction = createMarcPieceAction({
  definition: {
    id: "linkedin_queue",
    name: "Queue LinkedIn reply",
    description: "Approvals row for paste-send (no API post).",
    category: "integrations",
    group: "linkedin",
    gate: "asks",
    intents: ["linkedin_queue"],
    implementation: { module: "slack-ops", intent: "linkedin_queue" },
    examples: ["queue linkedin reply"],
    requiresDatabase: true,
    rules: [...LINKEDIN_PIECE_RULES, "Requires a draft from linkedin_draft; no auto-DM."],
    parameters: [],
  },
  run: async () => ({
    text: await marcQueueLinkedInReplyApproval(),
    asked: null,
  }),
});