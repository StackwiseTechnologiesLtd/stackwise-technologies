import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import type { ContentCalendarAccess } from "@/lib/content-calendar/access";
import { getContentCalendarAccessForEmail } from "@/lib/content-calendar/access";

type SessionPayload = { email: string; exp: number };

export type ContentCalendarApiContext = {
  session: SessionPayload;
  access: ContentCalendarAccess;
};

export async function requireContentCalendarApiAccess(options?: {
  manageTeam?: boolean;
}): Promise<ContentCalendarApiContext | NextResponse> {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const access = await getContentCalendarAccessForEmail(session.email);
  if (!access) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (options?.manageTeam && !access.canManageTeam) {
    return NextResponse.json({ error: "Team admin only" }, { status: 403 });
  }
  return { session, access };
}

export function isContentCalendarApiError(
  value: ContentCalendarApiContext | NextResponse,
): value is NextResponse {
  return value instanceof NextResponse;
}