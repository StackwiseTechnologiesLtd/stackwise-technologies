import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getScopeGrantForEmail = vi.fn();

vi.mock("@/lib/admin/scope-grants-repository", () => ({
  getScopeGrantForEmail: (...args: unknown[]) =>
    getScopeGrantForEmail(...args),
}));

import { userAvatarUrlForAdminEmail } from "@/lib/avatars/user-avatar.server";

describe("userAvatarUrlForAdminEmail", () => {
  beforeEach(() => {
    getScopeGrantForEmail.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("falls back without querying when no database is configured", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const url = await userAvatarUrlForAdminEmail("e2e@stackwise.test");
    expect(typeof url).toBe("string");
    expect(url.length).toBeGreaterThan(0);
    expect(getScopeGrantForEmail).not.toHaveBeenCalled();
  });

  it("falls back when the grant lookup fails", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://example.invalid/db");
    getScopeGrantForEmail.mockRejectedValue(
      new Error("DATABASE_URL is required"),
    );
    const url = await userAvatarUrlForAdminEmail("e2e@stackwise.test");
    expect(typeof url).toBe("string");
    expect(url.length).toBeGreaterThan(0);
  });

  it("uses the grant label when the lookup succeeds", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://example.invalid/db");
    getScopeGrantForEmail.mockResolvedValue({
      label: "Grant Label",
      avatarGender: null,
    });
    const withGrant = await userAvatarUrlForAdminEmail("e2e@stackwise.test");
    getScopeGrantForEmail.mockResolvedValue(null);
    const withoutGrant =
      await userAvatarUrlForAdminEmail("e2e@stackwise.test");
    expect(withGrant).not.toBe(withoutGrant);
  });
});
