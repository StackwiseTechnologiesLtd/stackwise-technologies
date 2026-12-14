import "server-only";

import type { AdminPortalScopeGrant } from "@/lib/admin/scope-grants-repository";
import {
  PORTAL_SCOPE_CONTENT_CALENDAR,
  PORTAL_SCOPE_INSTAGRAM,
  scopeLabel,
  type PortalScopeId,
} from "@/lib/admin/portal-scopes";
import type { ContentCalendarOperatorGrant } from "@/lib/content-calendar/grants-repository";
import type { InstagramOperatorGrant } from "@/lib/instagram/grants-repository";
import { listSystemAdminMembers, type SystemAdminMemberRow } from "@/lib/admin/system-admin-members";
import { avatarUrlForAdminMember } from "@/lib/avatars/member-avatar";
import type { FolkAvatarGender } from "@/lib/avatars/folk-gender";
import { parseAdminEmails } from "@/lib/otp/identity";

export type PortalMemberRow = {
  email: string;
  label: string | null;
  avatarGender: FolkAvatarGender | null;
  avatarUrl: string;
  scopes: PortalScopeId[];
  instagramAccountId: string | null;
  instagram: {
    grantId: string;
    instagramAccountId: string | null;
  } | null;
  contentCalendar: { grantId: string } | null;
};

export type AdminMemberOwnerRow = {
  email: string;
  avatarUrl: string;
};

export type MembersDirectory = {
  systemMembers: SystemAdminMemberRow[];
  owners: AdminMemberOwnerRow[];
  portalMembers: PortalMemberRow[];
  summary: string;
};

function inferScopesFromLegacy(
  ig: InstagramOperatorGrant | undefined,
  cal: ContentCalendarOperatorGrant | undefined,
): PortalScopeId[] {
  const scopes: PortalScopeId[] = [];
  if (ig) scopes.push(PORTAL_SCOPE_INSTAGRAM);
  if (cal) scopes.push(PORTAL_SCOPE_CONTENT_CALENDAR);
  return scopes;
}

type PortalMemberDraft = Omit<PortalMemberRow, "avatarUrl">;

export function mergePortalMembers(input: {
  scopeGrants: AdminPortalScopeGrant[];
  instagramGrants: InstagramOperatorGrant[];
  calendarGrants: ContentCalendarOperatorGrant[];
}): PortalMemberRow[] {
  const byEmail = new Map<string, PortalMemberDraft>();

  for (const g of input.scopeGrants) {
    byEmail.set(g.email, {
      email: g.email,
      label: g.label,
      avatarGender: g.avatarGender,
      scopes: g.scopes,
      instagramAccountId: g.instagramAccountId,
      instagram: null,
      contentCalendar: null,
    });
  }

  for (const g of input.instagramGrants) {
    const existing = byEmail.get(g.email);
    const scopes =
      existing?.scopes.length
        ? existing.scopes
        : inferScopesFromLegacy(g, undefined);
    if (!scopes.includes(PORTAL_SCOPE_INSTAGRAM)) {
      scopes.push(PORTAL_SCOPE_INSTAGRAM);
    }
    byEmail.set(g.email, {
      email: g.email,
      label: g.label ?? existing?.label ?? null,
      avatarGender: existing?.avatarGender ?? null,
      scopes,
      instagramAccountId: g.instagramAccountId ?? existing?.instagramAccountId ?? null,
      instagram: {
        grantId: g.id,
        instagramAccountId: g.instagramAccountId,
      },
      contentCalendar: existing?.contentCalendar ?? null,
    });
  }

  for (const g of input.calendarGrants) {
    const existing = byEmail.get(g.email);
    const scopes = existing?.scopes.length
      ? [...existing.scopes]
      : inferScopesFromLegacy(undefined, g);
    if (!scopes.includes(PORTAL_SCOPE_CONTENT_CALENDAR)) {
      scopes.push(PORTAL_SCOPE_CONTENT_CALENDAR);
    }
    byEmail.set(g.email, {
      email: g.email,
      label: g.label ?? existing?.label ?? null,
      avatarGender: existing?.avatarGender ?? null,
      scopes,
      instagramAccountId: existing?.instagramAccountId ?? null,
      instagram: existing?.instagram ?? null,
      contentCalendar: { grantId: g.id },
    });
  }

  return [...byEmail.values()]
    .sort((a, b) => a.email.localeCompare(b.email))
    .map((row) => ({
      ...row,
      avatarUrl: avatarUrlForAdminMember(row.email, row.label, row.avatarGender),
    }));
}

export function buildMembersDirectory(input: {
  scopeGrants: AdminPortalScopeGrant[];
  instagramGrants: InstagramOperatorGrant[];
  calendarGrants: ContentCalendarOperatorGrant[];
}): MembersDirectory {
  const systemMembers = listSystemAdminMembers();
  const owners = parseAdminEmails().map((email) => ({
    email,
    avatarUrl: avatarUrlForAdminMember(email, null, null),
  }));
  const portalMembers = mergePortalMembers(input);
  const headcount = owners.length + portalMembers.length;
  const summary =
    systemMembers.length > 0
      ? `${headcount} people · ${systemMembers.length} agent${systemMembers.length === 1 ? "" : "s"} in Stackwise admin`
      : `${headcount} people in Stackwise admin`;
  return { systemMembers, owners, portalMembers, summary };
}

export function scopeChipLabels(scopes: PortalScopeId[]): string[] {
  return scopes.map((id) => scopeLabel(id));
}