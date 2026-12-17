import { NextResponse } from "next/server";
import { sendDeliveryPortalLoginOtp } from "@/lib/agency/delivery-portal-otp";

type RouteParams = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { token } = await params;
  const body = (await request.json()) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email : "";

  try {
    const result = await sendDeliveryPortalLoginOtp(token, email);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send code" },
      { status: 400 },
    );
  }
}