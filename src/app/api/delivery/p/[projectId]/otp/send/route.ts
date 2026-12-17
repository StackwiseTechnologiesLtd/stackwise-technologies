import { NextResponse } from "next/server";
import { sendDeliveryPortalProjectLoginOtp } from "@/lib/agency/delivery-portal-otp";

type RouteParams = { params: Promise<{ projectId: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { projectId } = await params;
  const body = (await request.json()) as { email?: unknown };
  const email = typeof body.email === "string" ? body.email : "";

  try {
    const result = await sendDeliveryPortalProjectLoginOtp(projectId, email);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send code" },
      { status: 400 },
    );
  }
}