import { isAllowedAdminEmail, normalizeAdminEmail } from "@/lib/otp/identity";
import { getContentCalendarGrantForEmail } from "@/lib/content-calendar/grants-repository";

export type ContentCalendarAccess = {
  kind: "owner" | "editor";
  email: string;
  canManageTeam: boolean;
};

export async function getContentCalendarAccessForEmail(
  email: string,
): Promise<ContentCalendarAccess | null> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;

  if (isAllowedAdminEmail(normalized)) {
    return {
      kind: "owner",
      email: normalized,
      canManageTeam: true,
    };
  }

  const grant = await getContentCalendarGrantForEmail(normalized);
  if (!grant) return null;

  return {
    kind: "editor",
    email: normalized,
    canManageTeam: false,
  };
}

export async function isAllowedContentCalendarLogin(email: string): Promise<boolean> {
  const access = await getContentCalendarAccessForEmail(email);
  return Boolean(access);
}