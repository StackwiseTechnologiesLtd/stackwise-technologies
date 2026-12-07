import { NextResponse } from "next/server";
import { buildDigestPreviewForEmail } from "@/lib/content-calendar/digest-preview-service";
import {
  digestPrefsHttpStatus,
  digestPrefsSetupError,
} from "@/lib/content-calendar/digest-prefs-repository";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

export async function GET() {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  try {
    const preview = await buildDigestPreviewForEmail(ctx.session.email);
    return NextResponse.json({
      subject: preview.subject,
      preheader: preview.preheader,
      displayDate: preview.displayDate,
      stats: preview.stats,
      html: preview.html,
      text: preview.text,
      calendarUrl: preview.calendarUrl,
      settingsUrl: preview.settingsUrl,
      quickItems: preview.quickItems,
      digestEnabled: preview.prefs.dailyDigestEnabled,
    });
  } catch (error) {
    const message = digestPrefsSetupError(error);
    return NextResponse.json({ error: message }, { status: digestPrefsHttpStatus(error) });
  }
}