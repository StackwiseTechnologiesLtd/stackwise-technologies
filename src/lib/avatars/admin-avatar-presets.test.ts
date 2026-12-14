import { describe, expect, it } from "vitest";

import { resolveAdminAvatarPreset } from "@/lib/avatars/admin-avatar-presets";

describe("resolveAdminAvatarPreset", () => {
  it("maps Teddy/Daniel to teddy masculine", () => {
    expect(resolveAdminAvatarPreset("daniel@stackwisetechnologies.com")).toEqual({
      name: "teddy",
      gender: "masculine",
    });
    expect(resolveAdminAvatarPreset("teddy@example.com")).toEqual({
      name: "teddy",
      gender: "masculine",
    });
  });

  it("maps Edma to feminine", () => {
    expect(resolveAdminAvatarPreset("edma@stackwisetechnologies.com")).toEqual({
      name: "Edma",
      gender: "feminine",
    });
  });

  it("maps Marc to Marc 101 masculine", () => {
    expect(resolveAdminAvatarPreset("marc@stackwise.technologies.com")).toEqual({
      name: "Marc 101",
      gender: "masculine",
    });
  });
});