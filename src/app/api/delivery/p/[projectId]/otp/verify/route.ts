import { NextResponse } from "next/server";
import { verifyDeliveryPortalProjectLoginOtp } from "@/lib/agency/delivery-portal-otp";

type RouteParams = { params: Promise<{ projectId: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { projectId } = await params;
  const body = (await request.json()) as { email?: unknown; otp?: unknown };
  const email = typeof body.email === "string" ? body.email : "";
  const otp = typeof body.otp === "string" ? body.otp : "";

  try {
    const result = await verifyDeliveryPortalProjectLoginOtp(projectId, email, otp);
    return NextResponse.json({ ok: true, email: result.email });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid code" },
      { status: 400 },
    );
  }
}