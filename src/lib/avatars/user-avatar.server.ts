import "server-only";

import { resolveAdminAvatarPreset } from "@/lib/avatars/admin-avatar-presets";
import { avatarUrlForAdminMember } from "@/lib/avatars/member-avatar";
import type { UserProfileAvatarInput } from "@/lib/avatars/profile-avatar";
import { getScopeGrantForEmail } from "@/lib/admin/scope-grants-repository";

export async function userAvatarUrlForAdminEmail(
  email: string,
  options: Omit<UserProfileAvatarInput, "email" | "name" | "gender"> = {},
): Promise<string> {
  const size = options.size ?? 72;
  if (resolveAdminAvatarPreset(email)) {
    return avatarUrlForAdminMember(email, null, null, size);
  }
  const grant = await getScopeGrantForEmail(email);
  return avatarUrlForAdminMember(
    email,
    grant?.label ?? null,
    grant?.avatarGender ?? null,
    size,
  );
}