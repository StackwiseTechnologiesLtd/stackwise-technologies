import { NextResponse } from "next/server";
import {
  digestPrefsSetupError,
  ensureDigestPrefsForEmail,
  updateDigestPrefsForEmail,
} from "@/lib/content-calendar/digest-prefs-repository";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

export async function GET() {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  try {
    const prefs = await ensureDigestPrefsForEmail(ctx.session.email);
    return NextResponse.json({ prefs });
  } catch (error) {
    const message = digestPrefsSetupError(error);
    const status = message.includes("db:migrate") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function PATCH(request: Request) {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const prefs = await updateDigestPrefsForEmail(ctx.session.email, {
      dailyDigestEnabled: typeof body.dailyDigestEnabled === "boolean" ? body.dailyDigestEnabled : undefined,
      includeLinkedin: typeof body.includeLinkedin === "boolean" ? body.includeLinkedin : undefined,
      includeX: typeof body.includeX === "boolean" ? body.includeX : undefined,
      includeTrendingX: typeof body.includeTrendingX === "boolean" ? body.includeTrendingX : undefined,
      lookAheadDays: typeof body.lookAheadDays === "number" ? body.lookAheadDays : undefined,
      includeExpiredRecycle:
        typeof body.includeExpiredRecycle === "boolean" ? body.includeExpiredRecycle : undefined,
      expiredLookbackDays:
        typeof body.expiredLookbackDays === "number" ? body.expiredLookbackDays : undefined,
    });
    return NextResponse.json({ prefs });
  } catch (error) {
    const message = digestPrefsSetupError(error);
    const status = message.includes("db:migrate") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}