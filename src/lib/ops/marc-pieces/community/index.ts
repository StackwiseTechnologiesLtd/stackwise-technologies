/**
 * Community Marc pieces (pattern: cmnd-ai-api `activepieces/community/index.ts`).
 * Register one folder per third party; do not import the Activepieces monolith.
 */
import { calComPiece } from "@/lib/ops/marc-pieces/community/cal-com";
import { marcExtensionPiece } from "@/lib/ops/marc-pieces/community/cmnd-extension";
import { linkedInPiece } from "@/lib/ops/marc-pieces/community/linkedin";
import type { MarcPiece } from "@/lib/ops/marc-pieces/framework";

export { calComPiece, initCalComPiece } from "@/lib/ops/marc-pieces/community/cal-com";
export { linkedInPiece, initLinkedInPiece } from "@/lib/ops/marc-pieces/community/linkedin";
export {
  marcExtensionPiece,
  initMarcExtensionPiece,
  fetchMarcExtensionTools,
  runMarcExtensionTool,
} from "@/lib/ops/marc-pieces/community/cmnd-extension";

/** In-repo pieces assembled at build/runtime. Add LinkedIn, Huginn, etc. as folders here. */
export const MARC_COMMUNITY_PIECES: readonly MarcPiece[] = [
  calComPiece,
  linkedInPiece,
  marcExtensionPiece,
];