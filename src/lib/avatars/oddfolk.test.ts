import { describe, expect, it } from "vitest";

import { displayNameFromEmail } from "@/lib/avatars/display-name";
import {
  avatarSeedForUser,
  folkAvatarSvg,
  userAvatarUrl,
} from "@/lib/avatars/oddfolk";
import { userAvatarUrlForProfile } from "@/lib/avatars/profile-avatar";
import { opaqueAvatarSeed } from "@/lib/avatars/opaque-seed";

describe("oddfolk avatars", () => {
  it("derives stable opaque seeds from email", () => {
    const a = opaqueAvatarSeed("sam@example.com");
    const b = opaqueAvatarSeed("SAM@example.com");
    expect(a).toBe(b);
    expect(a).toHaveLength(24);
  });

  it("prefers display name over opaque id for the seed", () => {
    expect(
      avatarSeedForUser({ name: "Nora", userId: "user_abc" }),
    ).toBe("Nora");
  });

  it("uses gender in traits and avatar URLs", () => {
    const path = userAvatarUrl({ name: "Nora", gender: "feminine", size: 72 });
    expect(path).toContain("seed=Nora");
    expect(path).toContain("gender=feminine");
  });

  it("renders different SVGs when gender changes for the same name", () => {
    const fem = folkAvatarSvg({ name: "Nora", gender: "feminine", size: 64 });
    const masc = folkAvatarSvg({ name: "Nora", gender: "masculine", size: 64 });
    expect(fem).not.toBe(masc);
  });

  it("renders deterministic folk SVG for name and gender", () => {
    const one = folkAvatarSvg({ name: "teddy", gender: "masculine", size: 64 });
    const two = folkAvatarSvg({ name: "teddy", gender: "masculine", size: 64 });
    expect(one).toBe(two);
    expect(one).toContain('width="64"');
  });

  it("builds profile URLs from email display name when label is missing", () => {
    const path = userAvatarUrlForProfile({
      email: "sam.carter@ledgerly.com",
      gender: "masculine",
      size: 72,
    });
    expect(path).toContain("seed=Sam+Carter");
    expect(path).toContain("gender=masculine");
  });

  it("guesses display names from email", () => {
    expect(displayNameFromEmail("sam.carter@co.com")).toBe("Sam Carter");
  });
});