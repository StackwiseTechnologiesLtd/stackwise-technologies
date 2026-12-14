import { describe, expect, it } from "vitest";

import {
  avatarSeedForUser,
  folkAvatarSvg,
  userAvatarUrl,
} from "@/lib/avatars/oddfolk";
import { opaqueAvatarSeed } from "@/lib/avatars/opaque-seed";

describe("oddfolk avatars", () => {
  it("derives stable opaque seeds from email", () => {
    const a = opaqueAvatarSeed("sam@example.com");
    const b = opaqueAvatarSeed("SAM@example.com");
    expect(a).toBe(b);
    expect(a).toHaveLength(24);
  });

  it("prefers user id over name for the seed", () => {
    expect(
      avatarSeedForUser({ userId: "user_abc", name: "Sam" }),
    ).toBe("user_abc");
  });

  it("renders deterministic folk SVG for a seed", () => {
    const one = folkAvatarSvg({ userId: "teddy", size: 64 });
    const two = folkAvatarSvg({ userId: "teddy", size: 64 });
    expect(one).toBe(two);
    expect(one).toContain("<svg");
    expect(one).toContain('width="64"');
  });

  it("builds inkfolk-compatible avatar paths", () => {
    const path = userAvatarUrl({ name: "Nora", size: 72 });
    expect(path).toMatch(/^\/api\/v1\/folk\/svg\?/);
    expect(path).toContain("seed=Nora");
    expect(path).toContain("motion=false");
  });
});