import { handleEmmaHeartbeat } from "@/lib/ops/emma-bridge/http";

export const dynamic = "force-dynamic";

/** Emma heartbeat: HMAC-signed; extends the claim lease for long work. */
export async function POST(request: Request) {
  return handleEmmaHeartbeat(request);
}
