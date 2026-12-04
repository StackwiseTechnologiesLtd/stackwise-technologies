import {
  PORTAL_SCOPE_CONTENT_CALENDAR,
  PORTAL_SCOPE_INSTAGRAM,
  type PortalScopeId,
} from "@/lib/admin/portal-scopes";
import {
  deleteContentCalendarGrant,
  getContentCalendarGrantForEmail,
  upsertContentCalendarGrant,
} from "@/lib/content-calendar/grants-repository";
import {
  deleteInstagramGrant,
  getInstagramGrantForEmail,
  upsertInstagramGrant,
} from "@/lib/instagram/grants-repository";

export async function syncLegacyGrantsFromScopes(input: {
  email: string;
  label?: string | null;
  scopes: PortalScopeId[];
  instagramAccountId?: string | null;
  createdBy?: string | null;
}): Promise<void> {
  const hasInstagram = input.scopes.includes(PORTAL_SCOPE_INSTAGRAM);
  const hasCalendar = input.scopes.includes(PORTAL_SCOPE_CONTENT_CALENDAR);

  if (hasInstagram) {
    await upsertInstagramGrant({
      email: input.email,
      label: input.label,
      instagramAccountId: input.instagramAccountId ?? null,
      createdBy: input.createdBy,
    });
  } else {
    const ig = await getInstagramGrantForEmail(input.email);
    if (ig) await deleteInstagramGrant(ig.id);
  }

  if (hasCalendar) {
    await upsertContentCalendarGrant({
      email: input.email,
      label: input.label,
      createdBy: input.createdBy,
    });
  } else {
    const cal = await getContentCalendarGrantForEmail(input.email);
    if (cal) await deleteContentCalendarGrant(cal.id);
  }
}