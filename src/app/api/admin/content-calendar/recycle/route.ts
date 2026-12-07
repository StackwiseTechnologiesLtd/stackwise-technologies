import { NextResponse } from "next/server";
import { expiredLookbackStart, suggestRecycleDate } from "@/lib/content-calendar/expired-posts";
import { recycleContentCalendarPosts } from "@/lib/content-calendar/repository";
import { isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

export async function POST(request: Request) {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  let body: { ids?: string[]; scheduledOn?: string; allExpired?: boolean; lookback?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const today = startOfDay(new Date());
  const todayIso = isoDateLocal(today);
  const scheduledOn = body.scheduledOn ?? suggestRecycleDate(today);

  try {
    if (body.allExpired) {
      const from = expiredLookbackStart(today, body.lookback ?? 60);
      const result = await recycleContentCalendarPosts({
        scheduledOn,
        before: todayIso,
        from,
      });
      return NextResponse.json(result);
    }

    if (!body.ids?.length) {
      return NextResponse.json({ error: "ids or allExpired required" }, { status: 400 });
    }

    const result = await recycleContentCalendarPosts({
      ids: body.ids,
      scheduledOn,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Recycle failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}