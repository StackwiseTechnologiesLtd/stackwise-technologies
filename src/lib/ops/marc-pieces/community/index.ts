/**
 * Community Marc pieces (Activepieces-style folders, in-repo only).
 * Register one folder per third party.
 */
import { calComPiece } from "@/lib/ops/marc-pieces/community/cal-com";
import { instagramPiece } from "@/lib/ops/marc-pieces/community/instagram";
import { remoteToolsPiece } from "@/lib/ops/marc-pieces/community/remote-tools";
import { linkedInPiece } from "@/lib/ops/marc-pieces/community/linkedin";
import { emmaBridgePiece } from "@/lib/ops/marc-pieces/community/emma-bridge";
import type { MarcPiece } from "@/lib/ops/marc-pieces/framework";

export { emmaBridgePiece, initEmmaBridgePiece } from "@/lib/ops/marc-pieces/community/emma-bridge";
export { calComPiece, initCalComPiece } from "@/lib/ops/marc-pieces/community/cal-com";
export { linkedInPiece, initLinkedInPiece } from "@/lib/ops/marc-pieces/community/linkedin";
export { instagramPiece, initInstagramPiece } from "@/lib/ops/marc-pieces/community/instagram";
export {
  remoteToolsPiece,
  initRemoteToolsPiece,
  fetchMarcRemoteTools,
  runMarcRemoteTool,
} from "@/lib/ops/marc-pieces/community/remote-tools";

/** In-repo pieces assembled at build/runtime. Add LinkedIn, Huginn, etc. as folders here. */
export const MARC_COMMUNITY_PIECES: readonly MarcPiece[] = [
  calComPiece,
  linkedInPiece,
  instagramPiece,
  remoteToolsPiece,
  emmaBridgePiece,
];