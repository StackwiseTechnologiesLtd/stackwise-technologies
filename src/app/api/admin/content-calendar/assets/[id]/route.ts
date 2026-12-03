import { NextResponse } from "next/server";
import { deleteContentCalendarAsset } from "@/lib/content-calendar/repository";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

type RouteCtx = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, ctx: RouteCtx) {
  const auth = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(auth)) return auth;

  const { id } = await ctx.params;
  try {
    await deleteContentCalendarAsset(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}