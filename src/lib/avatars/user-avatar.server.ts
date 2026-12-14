import "server-only";

import { userAvatarUrl, type UserAvatarOptions } from "@/lib/avatars/oddfolk";
import { opaqueAvatarSeed } from "@/lib/avatars/opaque-seed";

export function userAvatarUrlForEmail(
  email: string,
  options: Omit<UserAvatarOptions, "userId" | "name"> = {},
): string {
  return userAvatarUrl({
    ...options,
    userId: opaqueAvatarSeed(email),
  });
}