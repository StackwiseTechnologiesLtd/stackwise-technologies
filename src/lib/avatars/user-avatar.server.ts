import "server-only";

import { resolveAdminAvatarPreset } from "@/lib/avatars/admin-avatar-presets";
import { userAvatarUrlForProfile, type UserProfileAvatarInput } from "@/lib/avatars/profile-avatar";
import { getScopeGrantForEmail } from "@/lib/admin/scope-grants-repository";

export async function userAvatarUrlForAdminEmail(
  email: string,
  options: Omit<UserProfileAvatarInput, "email" | "name" | "gender"> = {},
): Promise<string> {
  const preset = resolveAdminAvatarPreset(email);
  const grant = preset ? null : await getScopeGrantForEmail(email);
  return userAvatarUrlForProfile({
    ...options,
    email,
    name: preset?.name ?? grant?.label,
    gender: preset?.gender ?? grant?.avatarGender,
  });
}