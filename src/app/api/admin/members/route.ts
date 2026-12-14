import { NextResponse } from "next/server";
import { buildMembersDirectory } from "@/lib/admin/members-directory";
import { isOwnerApiError, requireOwnerAdminSession } from "@/lib/admin/owner-api-auth";
import { syncLegacyGrantsFromScopes } from "@/lib/admin/portal-scope-sync";
import { PORTAL_SCOPE_GROUPS, parsePortalScopeIds } from "@/lib/admin/portal-scopes";
import {
  deleteScopeGrant,
  getScopeGrantForEmail,
  listScopeGrants,
  upsertScopeGrant,
} from "@/lib/admin/scope-grants-repository";
import {
  deleteContentCalendarGrant,
  getContentCalendarGrantForEmail,
  listContentCalendarGrants,
} from "@/lib/content-calendar/grants-repository";
import {
  deleteInstagramGrant,
  getInstagramGrantForEmail,
  listInstagramGrants,
} from "@/lib/instagram/grants-repository";
import { listAccounts } from "@/lib/instagram/repository";
import { parseFolkAvatarGender } from "@/lib/avatars/folk-gender";
import { normalizeAdminEmail } from "@/lib/otp/identity";

export const dynamic = "force-dynamic";

async function loadDirectoryPayload() {
  const [scopeGrants, instagramGrants, calendarGrants, accounts] = await Promise.all([
    listScopeGrants(),
    listInstagramGrants(),
    listContentCalendarGrants(),
    listAccounts(),
  ]);
  const directory = buildMembersDirectory({
    scopeGrants,
    instagramGrants,
    calendarGrants,
  });
  return {
    ...directory,
    scopeGroups: PORTAL_SCOPE_GROUPS,
    accounts: accounts.map((a) => ({
      id: a.id,
      label: a.username ? `@${a.username}` : a.igUserId,
    })),
  };
}

export async function GET() {
  const ctx = await requireOwnerAdminSession();
  if (isOwnerApiError(ctx)) return ctx;
  return NextResponse.json(await loadDirectoryPayload());
}

type SaveBody = {
  email?: string;
  label?: string | null;
  avatarGender?: string | null;
  scopes?: unknown;
  instagramAccountId?: string | null;
};

export async function POST(request: Request) {
  const ctx = await requireOwnerAdminSession();
  if (isOwnerApiError(ctx)) return ctx;

  const body = (await request.json()) as SaveBody;
  const normalized = normalizeAdminEmail(String(body.email ?? ""));
  if (!normalized) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const scopes = parsePortalScopeIds(body.scopes);
  if (scopes.length === 0) {
    return NextResponse.json(
      { error: "Select at least one area of access" },
      { status: 400 },
    );
  }

  const label = body.label ? String(body.label).trim() : null;
  let avatarGender = null as ReturnType<typeof parseFolkAvatarGender> | null;
  if (body.avatarGender !== undefined && body.avatarGender !== null && body.avatarGender !== "") {
    const parsed = parseFolkAvatarGender(body.avatarGender);
    if (!parsed) {
      return NextResponse.json({ error: "Invalid avatar gender" }, { status: 400 });
    }
    avatarGender = parsed;
  }
  const instagramAccountId: string | null = body.instagramAccountId
    ? String(body.instagramAccountId).trim()
    : null;

  if (instagramAccountId) {
    const accounts = await listAccounts();
    if (!accounts.some((a) => a.id === instagramAccountId)) {
      return NextResponse.json({ error: "Unknown Instagram account" }, { status: 400 });
    }
  }

  await upsertScopeGrant({
    email: normalized,
    label,
    avatarGender,
    scopes,
    instagramAccountId,
    createdBy: ctx.session.email,
  });
  await syncLegacyGrantsFromScopes({
    email: normalized,
    label,
    scopes,
    instagramAccountId,
    createdBy: ctx.session.email,
  });

  const payload = await loadDirectoryPayload();
  const row = payload.portalMembers.find((m) => m.email === normalized);
  return NextResponse.json({ member: row, ...payload });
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

  const scope = await getScopeGrantForEmail(normalized);
  const [ig, cal] = await Promise.all([
    getInstagramGrantForEmail(normalized),
    getContentCalendarGrantForEmail(normalized),
  ]);

  if (scope) await deleteScopeGrant(normalized);
  if (ig) await deleteInstagramGrant(ig.id);
  if (cal) await deleteContentCalendarGrant(cal.id);

  if (!scope && !ig && !cal) {
    return NextResponse.json({ error: "No portal grants for email" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}