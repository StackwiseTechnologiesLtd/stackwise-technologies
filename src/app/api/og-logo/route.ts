import { stackwiseMarkSvgResponse } from "@/lib/brand/stackwise-mark-svg";

/** Fallback brand mark (`/api/og-logo`) — middleware always allows `/api/*`. */
export function GET() {
  return stackwiseMarkSvgResponse();
}