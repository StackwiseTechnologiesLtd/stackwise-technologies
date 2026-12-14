import { displayNameFromEmail } from "@/lib/avatars/display-name";
import { parseFolkAvatarGender } from "@/lib/avatars/folk-gender";
import { opaqueAvatarSeed } from "@/lib/avatars/opaque-seed";
import { userAvatarUrl, type UserAvatarOptions } from "@/lib/avatars/oddfolk";

export type UserProfileAvatarInput = {
  email?: string;
  name?: string | null;
  gender?: unknown;
} & Omit<UserAvatarOptions, "name" | "gender" | "userId">;

export function userAvatarUrlForProfile(input: UserProfileAvatarInput): string {
  const name = input.name?.trim() || (input.email ? displayNameFromEmail(input.email) : "");
  const gender = parseFolkAvatarGender(input.gender);

  if (name) {
    return userAvatarUrl({
      ...input,
      name,
      gender,
    });
  }

  if (input.email) {
    const { name: _omitName, ...rest } = input;
    return userAvatarUrl({
      ...rest,
      userId: opaqueAvatarSeed(input.email),
      gender,
    });
  }

  const { name: _omitName, ...rest } = input;
  return userAvatarUrl({ ...rest, gender });
}