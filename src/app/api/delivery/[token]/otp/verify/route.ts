import { NextResponse } from "next/server";
import { verifyDeliveryPortalLoginOtp } from "@/lib/agency/delivery-portal-otp";

type RouteParams = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { token } = await params;
  const body = (await request.json()) as { email?: unknown; otp?: unknown };
  const email = typeof body.email === "string" ? body.email : "";
  const otp = typeof body.otp === "string" ? body.otp : "";

  try {
    const result = await verifyDeliveryPortalLoginOtp(token, email, otp);
    return NextResponse.json({ ok: true, email: result.email });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid code" },
      { status: 400 },
    );
  }
}