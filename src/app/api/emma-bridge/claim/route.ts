import { handleEmmaPending } from "@/lib/ops/emma-bridge/http";

export const dynamic = "force-dynamic";

/** Explicit claim alias of the pending poll (POST, HMAC-signed). */
export async function POST(request: Request) {
  return handleEmmaPending(request);
}
