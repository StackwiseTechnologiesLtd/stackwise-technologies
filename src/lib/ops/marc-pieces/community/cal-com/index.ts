import { createMarcPiece } from "@/lib/ops/marc-pieces/framework";
import { calComSlotsAction } from "@/lib/ops/marc-pieces/community/cal-com/actions/slots";
import { calComStatusAction } from "@/lib/ops/marc-pieces/community/cal-com/actions/status";

/** Activepieces-style Cal.com piece (in-repo; no `@activepieces/pieces-framework`). */
export const initCalComPiece = () =>
  createMarcPiece({
    id: "calcom",
    displayName: "Cal.com",
    description: "Discovery scheduling via Cal.com (Google-backed calendar).",
    logoUrl: "https://cal.com/favicon.ico",
    authors: ["stackwise"],
    minimumSupportedRelease: "0.2.0",
    auth: {
      type: "env",
      displayName: "Cal.com API key + booking URL",
      keys: [
        { key: "CAL_COM_API_KEY", label: "Cal.com API key", required: false },
        { key: "NEXT_PUBLIC_CAL_COM_BOOKING_URL", label: "Public booking URL", required: false },
        { key: "CAL_COM_API_KEY_EXPIRES_AT", label: "Key expiry YYYY-MM-DD", required: false },
      ],
    },
    actions: [calComStatusAction, calComSlotsAction],
  });

export const calComPiece = initCalComPiece();