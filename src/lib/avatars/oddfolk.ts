import {
  avatarPath,
  createAvatar,
  parseSettings,
  type Settings,
} from "@oddfolk/avatars";

import type { FolkAvatarGender } from "@/lib/avatars/folk-gender";

export type FolkAvatarStyle = "folk" | "ink";

export type UserAvatarOptions = {
  /** Inkfolk seed — use the person’s display name when you have it. */
  name?: string;
  /** Opaque id when no display name is available. */
  userId?: string;
  gender?: FolkAvatarGender;
  style?: FolkAvatarStyle;
  size?: number;
  shape?: Settings["shape"];
  motion?: boolean;
  traits?: Settings["traits"];
};

const DEFAULT_STYLE: FolkAvatarStyle = "folk";

/** Name first so the portrait matches Inkfolk’s “same name + gender” rule. */
export function avatarSeedForUser(options: UserAvatarOptions): string {
  const name = options.name?.trim();
  if (name) return name.slice(0, 128);

  const userId = options.userId?.trim();
  if (userId) return userId.slice(0, 128);

  return "Alex";
}

function avatarTraits(options: UserAvatarOptions): Settings["traits"] | undefined {
  const merged: NonNullable<Settings["traits"]> = { ...options.traits };
  if (options.gender) merged.gender = options.gender;
  return Object.keys(merged).length > 0 ? merged : undefined;
}

export function folkAvatarSettings(options: UserAvatarOptions): Settings {
  return {
    style: options.style ?? DEFAULT_STYLE,
    seed: avatarSeedForUser(options),
    size: options.size ?? 128,
    shape: options.shape ?? "rounded",
    motion: options.motion ?? false,
    traits: avatarTraits(options),
  };
}

export function folkAvatarSvg(options: UserAvatarOptions): string {
  return createAvatar(folkAvatarSettings(options));
}

export function folkAvatarDataUrl(options: UserAvatarOptions): string {
  const svg = folkAvatarSvg(options);
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Same-origin avatar image URL (Inkfolk-compatible `/api/v1/{style}/svg?…`). */
export function userAvatarUrl(options: UserAvatarOptions): string {
  const settings = folkAvatarSettings(options);
  return avatarPath(settings, "svg");
}

export { createAvatar, parseSettings };