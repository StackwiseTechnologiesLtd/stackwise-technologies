import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCalComKeyExpiryState,
  parseCalComKeyExpiresAt,
} from "@/lib/integrations/cal-com-key-expiry";

describe("cal-com-key-expiry", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("parses YYYY-MM-DD", () => {
    vi.stubEnv("CAL_COM_API_KEY_EXPIRES_AT", "2027-12-14");
    expect(parseCalComKeyExpiresAt()?.toISOString().slice(0, 10)).toBe("2027-12-14");
  });

  it("urgent when within 7 days", () => {
    vi.stubEnv("CAL_COM_API_KEY", "cal_live_test");
    vi.stubEnv("CAL_COM_API_KEY_EXPIRES_AT", "2026-12-20");
    const state = getCalComKeyExpiryState(new Date("2026-12-14T12:00:00.000Z"));
    expect(state.level).toBe("urgent");
    expect(state.daysLeft).toBeLessThanOrEqual(7);
  });
});