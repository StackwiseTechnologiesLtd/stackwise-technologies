export const FOLK_AVATAR_GENDERS = ["feminine", "masculine"] as const;

export type FolkAvatarGender = (typeof FOLK_AVATAR_GENDERS)[number];

export function parseFolkAvatarGender(value: unknown): FolkAvatarGender | undefined {
  if (value === "feminine" || value === "masculine") return value;
  return undefined;
}