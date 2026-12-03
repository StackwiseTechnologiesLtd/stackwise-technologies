import { NextResponse } from "next/server";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { getPortalAccessForEmail } from "@/lib/admin/portal-access";
import { OtpLockedError } from "@/lib/otp/lockout";
import { verifyAdminLoginOtp } from "@/lib/otp/admin";
import { normalizeAdminEmail } from "@/lib/otp/identity";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; otp?: string };
    const email = body.email?.trim() ?? "";
    const otp = body.otp?.trim() ?? "";

    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and code are required" },
        { status: 400 },
      );
    }

    const verified = await verifyAdminLoginOtp(email, otp);
    const token = await createSessionToken(verified.email);
    await setSessionCookie(token);

    const normalized = normalizeAdminEmail(verified.email);
    const portal = normalized ? await getPortalAccessForEmail(normalized) : null;
    const redirectTo = portal?.defaultRedirect ?? "/admin";

    return NextResponse.json({ ok: true, redirectTo });
  } catch (error) {
    if (error instanceof OtpLockedError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid code" },
      { status: 401 },
    );
  }
}
