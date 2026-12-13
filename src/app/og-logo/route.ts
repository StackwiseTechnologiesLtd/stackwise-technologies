import { stackwiseMarkSvgResponse } from "@/lib/brand/stackwise-mark-svg";

/** Brand mark at `/og-logo` (rewritten from `/og-logo.svg` on Workers when static assets 404). */
export function GET() {
  return stackwiseMarkSvgResponse();
}