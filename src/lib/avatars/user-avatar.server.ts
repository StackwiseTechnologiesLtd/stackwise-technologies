import "server-only";

import { resolveAdminAvatarPreset } from "@/lib/avatars/admin-avatar-presets";
import { avatarUrlForAdminMember } from "@/lib/avatars/member-avatar";
import type { UserProfileAvatarInput } from "@/lib/avatars/profile-avatar";
import { getScopeGrantForEmail } from "@/lib/admin/scope-grants-repository";
import { isDatabaseConfigured } from "@/lib/db/postgres";

export async function userAvatarUrlForAdminEmail(
  email: string,
  options: Omit<UserProfileAvatarInput, "email" | "name" | "gender"> = {},
): Promise<string> {
  const size = options.size ?? 72;
  if (resolveAdminAvatarPreset(email)) {
    return avatarUrlForAdminMember(email, null, null, size);
  }
  // The admin layout calls this on every page; a missing or unreachable
  // database must not take the whole admin shell down over an avatar.
  let grant: Awaited<ReturnType<typeof getScopeGrantForEmail>> = null;
  if (isDatabaseConfigured()) {
    try {
      grant = await getScopeGrantForEmail(email);
    } catch {
      grant = null;
    }
  }
  return avatarUrlForAdminMember(
    email,
    grant?.label ?? null,
    grant?.avatarGender ?? null,
    size,
  );
}