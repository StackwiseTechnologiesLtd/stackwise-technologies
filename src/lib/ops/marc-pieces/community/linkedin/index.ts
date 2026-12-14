import { linkedInDraftAction } from "@/lib/ops/marc-pieces/community/linkedin/actions/draft";
import { linkedInInboxAction } from "@/lib/ops/marc-pieces/community/linkedin/actions/inbox";
import { linkedInInboxSyncAction } from "@/lib/ops/marc-pieces/community/linkedin/actions/inbox-sync";
import { linkedInQueueAction } from "@/lib/ops/marc-pieces/community/linkedin/actions/queue";
import { linkedInStatusAction } from "@/lib/ops/marc-pieces/community/linkedin/actions/status";
import { linkedInPieceAuth } from "@/lib/ops/marc-pieces/community/linkedin/auth";
import { createMarcPiece } from "@/lib/ops/marc-pieces/framework";

/**
 * LinkedIn Marc piece — Growth Connect + Playwright + Neon cache.
 * Intentionally **not** modeled on Activepieces `linkedin` OAuth/API piece.
 */
export const initLinkedInPiece = () =>
  createMarcPiece({
    id: "linkedin",
    displayName: "LinkedIn (Growth Connect)",
    description:
      "Browser session, cached inbox, paste-send DMs. No LinkedIn Marketing or Messaging API.",
    logoUrl: "https://www.linkedin.com/favicon.ico",
    authors: ["stackwise"],
    minimumSupportedRelease: "0.2.0",
    auth: linkedInPieceAuth,
    actions: [
      linkedInStatusAction,
      linkedInInboxAction,
      linkedInInboxSyncAction,
      linkedInDraftAction,
      linkedInQueueAction,
    ],
  });

export const linkedInPiece = initLinkedInPiece();