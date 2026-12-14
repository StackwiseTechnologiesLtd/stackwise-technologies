import type { MarcPieceAuth } from "@/lib/ops/marc-pieces/framework";

/**
 * LinkedIn for Marc is **not** the official LinkedIn Marketing / Messaging API.
 * Operator browser session → Neon (`growth_platform_credentials` / connect flow).
 * Inbox via Playwright DOM extract locally; Worker reads cached rows only.
 */
export const linkedInPieceAuth: MarcPieceAuth = {
  type: "env",
  displayName: "Growth Connect session (browser, not LinkedIn API)",
  description:
    "Connect at /admin/growth/connect (LinkedIn). Session cookies live in Neon. " +
    "Sync inbox on your Mac (Playwright); production Worker reads cache unless GROWTH_LINKEDIN_SYNC=1. " +
    "No OAuth app DM send — operator pastes approved drafts in linkedin.com.",
  keys: [
    { key: "DATABASE_URL", label: "Neon (sessions + inbox cache)", required: true },
    { key: "OPENROUTER_API_KEY", label: "OpenRouter (AI drafts)", required: false },
  ],
};

export const LINKEDIN_PIECE_RULES = [
  "Never use or assume LinkedIn REST Messaging API — not integrated.",
  "Never claim a DM was sent; paste-only after Approvals.",
  "Inbox text must come from synced Neon rows, not invented threads.",
] as const;