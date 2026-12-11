import { describe, expect, it } from "vitest";
import { isPlatformSessionActive } from "@/lib/growth/platform-session";

describe("isPlatformSessionActive", () => {
  it("requires active session status", () => {
    expect(
      isPlatformSessionActive(
        [
          {
            platform: "linkedin",
            connected: true,
            sessionStatus: "challenge",
            updatedAt: null,
            lastSyncAt: null,
            displayLabel: null,
            lastHealthCheckAt: null,
            lastError: "Verification required",
            connectedAccountLabel: null,
          },
        ],
        "linkedin",
      ),
    ).toBe(false);
  });
});