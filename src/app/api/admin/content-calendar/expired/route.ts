import { NextResponse } from "next/server";
import { expiredLookbackStart, suggestRecycleDate } from "@/lib/content-calendar/expired-posts";
import { listExpiredContentCalendarPosts } from "@/lib/content-calendar/repository";
import { isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

export async function GET(request: Request) {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  const { searchParams } = new URL(request.url);
  const lookback = Number(searchParams.get("lookback") ?? "60");
  const today = startOfDay(new Date());
  const todayIso = isoDateLocal(today);
  const from = expiredLookbackStart(today, lookback);

  try {
    const posts = await listExpiredContentCalendarPosts({
      before: todayIso,
      from,
      limit: 100,
    });
    return NextResponse.json({
      posts,
      recycleTo: suggestRecycleDate(today),
      from,
      before: todayIso,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "List failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}