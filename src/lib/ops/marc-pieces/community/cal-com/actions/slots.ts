import { formatMarcCalComSlots } from "@/lib/ops/marc-cal";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const calComSlotsAction = createMarcPieceAction({
  definition: {
    id: "calcom_slots",
    name: "Cal.com next slots",
    description: "List next bookable slots from Cal.com (Google calendar sync).",
    category: "integrations",
    group: "calcom",
    gate: "reads",
    intents: ["calcom_slots"],
    implementation: { module: "slack-ops", intent: "calcom_slots" },
    examples: ["next slots", "cal.com slots"],
    env: [
      { key: "CAL_COM_API_KEY", label: "Cal.com API key (env fallback; store preferred)", required: false },
      { key: "NEXT_PUBLIC_CAL_COM_BOOKING_URL", label: "Public booking URL", required: true },
      { key: "CAL_COM_API_KEY_EXPIRES_AT", label: "Key expiry YYYY-MM-DD", required: false },
      { key: "TIMEZONE", label: "Display timezone", required: false },
    ],
    rules: [
      "Read-only; operator pastes link or slot times to the lead.",
      "Do not invent slots if API fails — return the public link.",
    ],
    parameters: [],
  },
  run: async () => ({
    text: await formatMarcCalComSlots(),
    asked: null,
  }),
});