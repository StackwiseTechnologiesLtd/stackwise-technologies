import { NextResponse } from "next/server";
import {
  isContentCalendarApiError,
  requireContentCalendarApiAccess,
} from "@/lib/content-calendar/api-auth";
import {
  deleteContentCalendarGrant,
  listContentCalendarGrants,
  upsertContentCalendarGrant,
} from "@/lib/content-calendar/grants-repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await requireContentCalendarApiAccess({ manageTeam: true });
  if (isContentCalendarApiError(ctx)) return ctx;
  const grants = await listContentCalendarGrants();
  return NextResponse.json({ grants });
}

export async function POST(request: Request) {
  const ctx = await requireContentCalendarApiAccess({ manageTeam: true });
  if (isContentCalendarApiError(ctx)) return ctx;

  const body = (await request.json()) as Record<string, unknown>;
  const email = String(body.email ?? "").trim();
  const label = body.label ? String(body.label).trim() : null;

  if (!email) {
    return NextResponse.json({ error: "email required" }, { status: 400 });
  }

  const grant = await upsertContentCalendarGrant({
    email,
    label,
    createdBy: ctx.session.email,
  });
  return NextResponse.json({ grant });
}

export async function DELETE(request: Request) {
  const ctx = await requireContentCalendarApiAccess({ manageTeam: true });
  if (isContentCalendarApiError(ctx)) return ctx;

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  await deleteContentCalendarGrant(id);
  return NextResponse.json({ ok: true });
}