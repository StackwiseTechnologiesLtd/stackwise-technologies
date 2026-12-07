import { NextResponse } from "next/server";
import { buildDigestPreviewForEmail } from "@/lib/content-calendar/digest-preview-service";
import { digestPrefsSetupError } from "@/lib/content-calendar/digest-prefs-repository";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";
import { sendEmail } from "@/lib/emails/sendEmail";

export async function POST() {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  try {
    const preview = await buildDigestPreviewForEmail(ctx.session.email);
    await sendEmail({
      to: ctx.session.email,
      template: "content-daily-digest",
      version: "0.0.1",
      metadata: {
        ...preview.emailMetadata,
        digestSubject: `[Preview] ${preview.subject}`,
      },
    });
    return NextResponse.json({ ok: true, to: ctx.session.email });
  } catch (error) {
    const message = digestPrefsSetupError(error);
    const status = message.includes("db:migrate") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}