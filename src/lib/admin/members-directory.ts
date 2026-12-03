import type { ContentCalendarOperatorGrant } from "@/lib/content-calendar/grants-repository";
import type { InstagramOperatorGrant } from "@/lib/instagram/grants-repository";
import { parseAdminEmails } from "@/lib/otp/identity";

export type PortalMemberRow = {
  email: string;
  label: string | null;
  instagram: {
    grantId: string;
    instagramAccountId: string | null;
  } | null;
  contentCalendar: { grantId: string } | null;
};

export type MembersDirectory = {
  owners: { email: string }[];
  portalMembers: PortalMemberRow[];
  summary: string;
};

export function mergePortalGrants(
  instagramGrants: InstagramOperatorGrant[],
  calendarGrants: ContentCalendarOperatorGrant[],
): PortalMemberRow[] {
  const byEmail = new Map<string, PortalMemberRow>();

  for (const g of instagramGrants) {
    const existing = byEmail.get(g.email);
    const label = g.label ?? existing?.label ?? null;
    byEmail.set(g.email, {
      email: g.email,
      label,
      instagram: {
        grantId: g.id,
        instagramAccountId: g.instagramAccountId,
      },
      contentCalendar: existing?.contentCalendar ?? null,
    });
  }

  for (const g of calendarGrants) {
    const existing = byEmail.get(g.email);
    const label = g.label ?? existing?.label ?? null;
    byEmail.set(g.email, {
      email: g.email,
      label,
      instagram: existing?.instagram ?? null,
      contentCalendar: { grantId: g.id },
    });
  }

  return [...byEmail.values()].sort((a, b) => a.email.localeCompare(b.email));
}

export function buildMembersDirectory(
  instagramGrants: InstagramOperatorGrant[],
  calendarGrants: ContentCalendarOperatorGrant[],
): MembersDirectory {
  const owners = parseAdminEmails().map((email) => ({ email }));
  const portalMembers = mergePortalGrants(instagramGrants, calendarGrants);
  const pending = 0;
  const summary = `${owners.length + portalMembers.length} people in Stackwise admin${
    pending ? ` · ${pending} pending` : ""
  }`;
  return { owners, portalMembers, summary };
}