import { createHash } from "node:crypto";

/** Deterministic opaque seed (does not expose email in avatar URLs). */
export function opaqueAvatarSeed(value: string): string {
  return createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex")
    .slice(0, 24);
}