import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { isAllowedAdminEmail } from "@/lib/otp/identity";

type SessionPayload = { email: string; exp: number };

export type OwnerAdminContext = {
  session: SessionPayload;
};

export async function requireOwnerAdminSession(): Promise<
  OwnerAdminContext | NextResponse
> {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAllowedAdminEmail(session.email)) {
    return NextResponse.json({ error: "Owners only" }, { status: 403 });
  }
  return { session };
}

export function isOwnerApiError(
  value: OwnerAdminContext | NextResponse,
): value is NextResponse {
  return value instanceof NextResponse;
}