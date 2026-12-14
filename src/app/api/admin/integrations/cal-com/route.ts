import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getCalComAvailableSlots, getCalComHealth } from "@/lib/integrations/cal-com";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const health = await getCalComHealth();
  const slots = health.configured
    ? await getCalComAvailableSlots({ limit: 8 })
    : { slots: [], error: health.error };

  return NextResponse.json({
    health,
    slots: slots.slots,
    slotsError: slots.error,
  });
}