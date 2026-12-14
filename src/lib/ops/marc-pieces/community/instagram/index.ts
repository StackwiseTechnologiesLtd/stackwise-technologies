import { instagramInboxAction } from "@/lib/ops/marc-pieces/community/instagram/actions/inbox";
import { instagramStatusAction } from "@/lib/ops/marc-pieces/community/instagram/actions/status";
import { instagramPieceAuth } from "@/lib/ops/marc-pieces/community/instagram/auth";
import { createMarcPiece } from "@/lib/ops/marc-pieces/framework";

export const initInstagramPiece = () =>
  createMarcPiece({
    id: "instagram",
    displayName: "Instagram (Meta in-repo)",
    description:
      "Comment-to-DM campaigns, delivery log, inbox threads. Not the Activepieces OAuth piece.",
    logoUrl: "https://www.instagram.com/favicon.ico",
    authors: ["stackwise"],
    minimumSupportedRelease: "0.2.0",
    auth: instagramPieceAuth,
    actions: [instagramStatusAction, instagramInboxAction],
  });

export const instagramPiece = initInstagramPiece();