import {
  avatarPath,
  createAvatar,
  parseSettings,
  type Settings,
} from "@oddfolk/avatars";

export type FolkAvatarStyle = "folk" | "ink";

export type UserAvatarOptions = {
  /** Stable user id or opaque seed — preferred for public avatar URLs. */
  userId?: string;
  name?: string;
  style?: FolkAvatarStyle;
  size?: number;
  shape?: Settings["shape"];
  motion?: boolean;
  traits?: Settings["traits"];
};

const DEFAULT_STYLE: FolkAvatarStyle = "folk";

/** Pick seed from id or display name (use server helper for email-based users). */
export function avatarSeedForUser(options: UserAvatarOptions): string {
  const userId = options.userId?.trim();
  if (userId) return userId.slice(0, 128);

  const name = options.name?.trim();
  if (name) return name.slice(0, 128);

  return "Alex";
}

export function folkAvatarSettings(options: UserAvatarOptions): Settings {
  return {
    style: options.style ?? DEFAULT_STYLE,
    seed: avatarSeedForUser(options),
    size: options.size ?? 128,
    shape: options.shape ?? "rounded",
    motion: options.motion ?? false,
    traits: options.traits,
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