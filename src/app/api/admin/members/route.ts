import { NextResponse } from "next/server";
import { buildMembersDirectory } from "@/lib/admin/members-directory";
import { isOwnerApiError, requireOwnerAdminSession } from "@/lib/admin/owner-api-auth";
import {
  deleteContentCalendarGrant,
  getContentCalendarGrantForEmail,
  listContentCalendarGrants,
  upsertContentCalendarGrant,
} from "@/lib/content-calendar/grants-repository";
import {
  deleteInstagramGrant,
  getInstagramGrantForEmail,
  listInstagramGrants,
  upsertInstagramGrant,
} from "@/lib/instagram/grants-repository";
import { listAccounts } from "@/lib/instagram/repository";
import { normalizeAdminEmail } from "@/lib/otp/identity";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await requireOwnerAdminSession();
  if (isOwnerApiError(ctx)) return ctx;

  const [instagramGrants, calendarGrants, accounts] = await Promise.all([
    listInstagramGrants(),
    listContentCalendarGrants(),
    listAccounts(),
  ]);

  const directory = buildMembersDirectory(instagramGrants, calendarGrants);
  return NextResponse.json({
    ...directory,
    accounts: accounts.map((a) => ({
      id: a.id,
      label: a.username ? `@${a.username}` : a.igUserId,
    })),
  });
}

type SaveBody = {
  email?: string;
  label?: string | null;
  instagramEnabled?: boolean;
  instagramAccountId?: string | null;
  contentCalendarEnabled?: boolean;
};

export async function POST(request: Request) {
  const ctx = await requireOwnerAdminSession();
  if (isOwnerApiError(ctx)) return ctx;

  const body = (await request.json()) as SaveBody;
  const normalized = normalizeAdminEmail(String(body.email ?? ""));
  if (!normalized) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const instagramEnabled = Boolean(body.instagramEnabled);
  const contentCalendarEnabled = Boolean(body.contentCalendarEnabled);
  if (!instagramEnabled && !contentCalendarEnabled) {
    return NextResponse.json(
      { error: "Enable at least one portal access" },
      { status: 400 },
    );
  }

  const label = body.label ? String(body.label).trim() : null;
  let instagramAccountId: string | null = body.instagramAccountId
    ? String(body.instagramAccountId).trim()
    : null;

  if (instagramEnabled && instagramAccountId) {
    const accounts = await listAccounts();
    if (!accounts.some((a) => a.id === instagramAccountId)) {
      return NextResponse.json({ error: "Unknown Instagram account" }, { status: 400 });
    }
  } else if (!instagramEnabled) {
    instagramAccountId = null;
  }

  if (instagramEnabled) {
    await upsertInstagramGrant({
      email: normalized,
      label,
      instagramAccountId,
      createdBy: ctx.session.email,
    });
  } else {
    const existing = await getInstagramGrantForEmail(normalized);
    if (existing) await deleteInstagramGrant(existing.id);
  }

  if (contentCalendarEnabled) {
    await upsertContentCalendarGrant({
      email: normalized,
      label,
      createdBy: ctx.session.email,
    });
  } else {
    const existing = await getContentCalendarGrantForEmail(normalized);
    if (existing) await deleteContentCalendarGrant(existing.id);
  }

  const [instagramGrants, calendarGrants] = await Promise.all([
    listInstagramGrants(),
    listContentCalendarGrants(),
  ]);
  const directory = buildMembersDirectory(instagramGrants, calendarGrants);
  const row = directory.portalMembers.find((m) => m.email === normalized);
  return NextResponse.json({ member: row, directory });
}

export async function DELETE(request: Request) {
  const ctx = await requireOwnerAdminSession();
  if (isOwnerApiError(ctx)) return ctx;

  const url = new URL(request.url);
  const emailParam = url.searchParams.get("email");
  const normalized = normalizeAdminEmail(emailParam ?? "");
  if (!normalized) {
    return NextResponse.json({ error: "email required" }, { status: 400 });
  }

  const [ig, cal] = await Promise.all([
    getInstagramGrantForEmail(normalized),
    getContentCalendarGrantForEmail(normalized),
  ]);
  if (ig) await deleteInstagramGrant(ig.id);
  if (cal) await deleteContentCalendarGrant(cal.id);

  if (!ig && !cal) {
    return NextResponse.json({ error: "No portal grants for email" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}