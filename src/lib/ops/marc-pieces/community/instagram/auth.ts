import type { MarcPieceAuth } from "@/lib/ops/marc-pieces/framework";

/** In-repo Meta webhooks + Graph on the Worker — not Activepieces `instagram-business`. */
export const instagramPieceAuth: MarcPieceAuth = {
  type: "env",
  displayName: "Meta Instagram (in-repo)",
  description:
    "OAuth and webhooks on /admin/instagram. DMs via Graph in messaging window; Marc reads status/inbox only until Phase A sign-off.",
  keys: [
    { key: "DATABASE_URL", label: "Neon (accounts, deliveries, inbox)", required: true },
    { key: "META_APP_SECRET", label: "Meta app secret (webhook verify)", required: false },
  ],
};

export const INSTAGRAM_PIECE_RULES = [
  "Never auto-send DMs from Marc without Approvals (Phase 6.3 manual reply in admin).",
  "Inbox summaries come from Neon instagram_* tables only.",
  "Promote threads via admin or growth bridge — no invented leads.",
] as const;