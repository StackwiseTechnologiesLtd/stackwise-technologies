import type { FolkAvatarGender } from "@/lib/avatars/folk-gender";
import { normalizeAdminEmail } from "@/lib/otp/identity";

export type AdminAvatarPreset = {
  name: string;
  gender?: FolkAvatarGender;
};

/** Built-in Stackwise admin portraits (Inkfolk seed + gender). */
const PRESET_BY_LOCAL_TOKEN: Record<string, AdminAvatarPreset> = {
  teddy: { name: "teddy", gender: "masculine" },
  daniel: { name: "teddy", gender: "masculine" },
  edma: { name: "Edma", gender: "feminine" },
  marc: { name: "marc 19", gender: "masculine" },
};

function presetsFromEnv(): Record<string, AdminAvatarPreset> {
  const raw = process.env.ADMIN_AVATAR_PROFILES?.trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, AdminAvatarPreset>;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, AdminAvatarPreset> = {};
    for (const [email, preset] of Object.entries(parsed)) {
      const key = normalizeAdminEmail(email);
      if (!key || !preset?.name?.trim()) continue;
      out[key] = {
        name: preset.name.trim().slice(0, 128),
        gender:
          preset.gender === "feminine" || preset.gender === "masculine"
            ? preset.gender
            : undefined,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function resolveAdminAvatarPreset(
  email: string,
): AdminAvatarPreset | null {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;

  const fromEnv = presetsFromEnv()[normalized];
  if (fromEnv) return fromEnv;

  const local = normalized.split("@")[0] ?? "";
  const tokens = local.split(/[._+-]+/).filter(Boolean);
  for (const token of tokens) {
    const hit = PRESET_BY_LOCAL_TOKEN[token];
    if (hit) return hit;
  }

  return null;
}
