import { NextResponse } from "next/server";
import {
  demoteContentCalendarPostsToPrepared,
  listPreparedContentCalendarPosts,
  promoteContentCalendarPosts,
  startContentCalendarPosts,
} from "@/lib/content-calendar/repository";
import {
  contentCalendarChannels,
  type ContentCalendarChannel,
} from "@/lib/content-calendar/types";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";

export async function GET(request: Request) {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  const { searchParams } = new URL(request.url);
  const channelParam = searchParams.get("channel");
  const channel =
    channelParam && contentCalendarChannels.includes(channelParam as ContentCalendarChannel)
      ? (channelParam as ContentCalendarChannel)
      : undefined;
  const limit = Number(searchParams.get("limit") ?? "50");
  const offset = Number(searchParams.get("offset") ?? "0");

  try {
    const result = await listPreparedContentCalendarPosts({ channel, limit, offset });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "List failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const ctx = await requireContentCalendarApiAccess();
  if (isContentCalendarApiError(ctx)) return ctx;

  const body = (await request.json()) as { ids?: string[]; action?: string };
  const ids = Array.isArray(body.ids) ? body.ids : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "ids required" }, { status: 400 });
  }

  const action =
    body.action === "start"
      ? "start"
      : body.action === "prepare"
        ? "prepare"
        : "schedule";

  try {
    const updated =
      action === "start"
        ? await startContentCalendarPosts(ids)
        : action === "prepare"
          ? await demoteContentCalendarPostsToPrepared(ids)
          : await promoteContentCalendarPosts(ids);
    return NextResponse.json({ action, updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}