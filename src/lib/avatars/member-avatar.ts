import { resolveAdminAvatarPreset } from "@/lib/avatars/admin-avatar-presets";
import type { FolkAvatarGender } from "@/lib/avatars/folk-gender";
import { userAvatarUrlForProfile } from "@/lib/avatars/profile-avatar";

export function avatarUrlForAdminMember(
  email: string,
  label: string | null,
  avatarGender: FolkAvatarGender | null,
  size = 40,
): string {
  const preset = resolveAdminAvatarPreset(email);
  return userAvatarUrlForProfile({
    email,
    name: preset?.name ?? label,
    gender: preset?.gender ?? avatarGender,
    size,
  });
}