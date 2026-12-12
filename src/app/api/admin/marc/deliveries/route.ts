import { getAdminSession } from "@/lib/auth/session";
import { listMarcSlackDeliveries } from "@/lib/ops/marc-conversations-repository";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const dayKey = params.get("day");
  const deliveryKind = params.get("kind");
  const limitRaw = params.get("limit");
  const limit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined;

  try {
    const deliveries = await listMarcSlackDeliveries({
      limit: Number.isFinite(limit) ? limit : 40,
      dayKey,
      deliveryKind,
    });
    return NextResponse.json({ deliveries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load deliveries";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}