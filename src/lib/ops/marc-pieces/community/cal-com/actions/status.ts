import { formatMarcCalComStatus } from "@/lib/ops/marc-cal";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const calComStatusAction = createMarcPieceAction({
  definition: {
    id: "calcom_status",
    name: "Cal.com status",
    description: "Cal.com connection and event types (link-only without API key).",
    category: "integrations",
    group: "calcom",
    gate: "reads",
    intents: ["calcom_status"],
    implementation: { module: "slack-ops", intent: "calcom_status" },
    examples: ["cal.com status", "check cal.com"],
    env: [
      { key: "NEXT_PUBLIC_CAL_COM_BOOKING_URL", label: "Public booking URL", required: false },
      { key: "CAL_COM_API_KEY", label: "Cal.com API key", required: false },
      { key: "CAL_COM_API_KEY_EXPIRES_AT", label: "Key expiry YYYY-MM-DD", required: false },
    ],
    rules: [
      "Read-only; never books on behalf of the guest.",
      "Share booking link from env when API is unset.",
    ],
    parameters: [],
  },
  run: async () => ({
    text: await formatMarcCalComStatus(),
    asked: null,
  }),
});