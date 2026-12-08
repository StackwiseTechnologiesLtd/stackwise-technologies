import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  outreachResponseStatuses,
  type OutreachResponseStatus,
} from "@/lib/growth/outreach-types";
import {
  holdOutreachDraft,
  restoreOutreachDraft,
  updateOutreachDraft,
  updateOutreachItemResponse,
} from "@/lib/growth/outreach-run";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  let body: {
    responseStatus?: string;
    responseNotes?: string | null;
    subjectLine?: string;
    bodyText?: string;
    hold?: boolean;
    restore?: boolean;
  } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "JSON body required" }, { status: 400 });
  }

  if (body.restore === true) {
    const item = await restoreOutreachDraft(id);
    if (!item) {
      return NextResponse.json({ error: "Draft is not held" }, { status: 404 });
    }
    return NextResponse.json({ item });
  }

  if (body.hold === true) {
    const item = await holdOutreachDraft(id);
    if (!item) {
      return NextResponse.json({ error: "Draft is no longer waiting" }, { status: 404 });
    }
    return NextResponse.json({ item });
  }

  if (typeof body.subjectLine === "string" || typeof body.bodyText === "string") {
    try {
      const item = await updateOutreachDraft(id, {
        subjectLine: body.subjectLine ?? "",
        bodyText: body.bodyText ?? "",
      });
      if (!item) {
        return NextResponse.json({ error: "Draft is no longer waiting" }, { status: 404 });
      }
      return NextResponse.json({ item });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Update failed";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  const status = body.responseStatus?.trim() as OutreachResponseStatus | undefined;
  if (!status || !outreachResponseStatuses.includes(status)) {
    return NextResponse.json(
      { error: `responseStatus must be one of: ${outreachResponseStatuses.join(", ")}` },
      { status: 400 },
    );
  }

  try {
    const item = await updateOutreachItemResponse(id, {
      responseStatus: status,
      responseNotes: body.responseNotes,
    });
    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    return NextResponse.json({ item });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
