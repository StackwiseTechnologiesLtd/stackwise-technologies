import { handleEmmaPending } from "@/lib/ops/emma-bridge/http";

export const dynamic = "force-dynamic";

/** Emma poller: HMAC-signed; idle returns 204 without querying Neon. */
export async function GET(request: Request) {
  return handleEmmaPending(request);
}
