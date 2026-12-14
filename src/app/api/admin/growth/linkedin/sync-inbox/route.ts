import { NextResponse } from "next/server";
import { authorizeGrowthApi } from "@/lib/growth/auth";
import { marcSyncLinkedInInbox } from "@/lib/ops/marc-linkedin";

export async function POST(request: Request) {
  const auth = await authorizeGrowthApi(request);
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const message = await marcSyncLinkedInInbox();
  const ok = !message.toLowerCase().includes("failed");
  return NextResponse.json({ ok, message }, { status: ok ? 200 : 500 });
}