import "server-only";

import { userAvatarUrlForProfile, type UserProfileAvatarInput } from "@/lib/avatars/profile-avatar";
import { getScopeGrantForEmail } from "@/lib/admin/scope-grants-repository";

export async function userAvatarUrlForAdminEmail(
  email: string,
  options: Omit<UserProfileAvatarInput, "email" | "name" | "gender"> = {},
): Promise<string> {
  const grant = await getScopeGrantForEmail(email);
  return userAvatarUrlForProfile({
    ...options,
    email,
    name: grant?.label,
    gender: grant?.avatarGender,
  });
}