import { NextResponse } from "next/server";
import { isAdminDevPreviewsEnabled } from "@/lib/admin/dev-previews";
import { getAdminSession } from "@/lib/auth/session";
import {
  buildEmailSamplePreview,
  listEmailSampleSummaries,
} from "@/lib/emails/build-email-sample-preview";
import { isEmailSampleId } from "@/lib/emails/email-sample-catalog";

export async function GET(req: Request) {
  if (!isAdminDevPreviewsEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ samples: listEmailSampleSummaries() });
  }

  if (!isEmailSampleId(id)) {
    return NextResponse.json({ error: "Unknown sample id" }, { status: 400 });
  }

  try {
    const origin = new URL(req.url);
    const siteBase = `${origin.protocol}//${origin.host}`;
    const preview = await buildEmailSamplePreview(id, { siteBase });
    return NextResponse.json(preview);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Preview failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}