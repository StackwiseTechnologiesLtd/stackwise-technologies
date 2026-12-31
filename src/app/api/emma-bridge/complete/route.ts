import { handleEmmaComplete } from "@/lib/ops/emma-bridge/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleEmmaComplete(request);
}
