import { NextResponse } from "next/server";
import { addContentCalendarAsset, addContentCalendarLink } from "@/lib/content-calendar/repository";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteCtx) {
  const auth = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(auth)) return auth;

  const { id } = await ctx.params;
  const form = await request.formData();
  const urlField = form.get("url");
  const file = form.get("file");

  try {
    if (typeof urlField === "string" && urlField.trim()) {
      const asset = await addContentCalendarLink(id, urlField);
      return NextResponse.json(asset);
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file or url is required" }, { status: 400 });
    }
    const asset = await addContentCalendarAsset(id, file);
    return NextResponse.json(asset);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}