import { describe, expect, it } from "vitest";
import {
  daysWaitingOnClient,
  formatDaysWaitingLabel,
  isWaitingOnClient,
} from "@/lib/contracts/client-wait";

describe("client-wait", () => {
  it("counts days since sent for SENT status", () => {
    const now = Date.parse("2026-01-15T12:00:00Z");
    expect(
      daysWaitingOnClient(
        { status: "SENT", sentAt: Date.parse("2026-01-01T12:00:00Z") },
        now,
      ),
    ).toBe(14);
    expect(isWaitingOnClient("ACCEPTED")).toBe(false);
    expect(formatDaysWaitingLabel(14)).toBe("14 days");
    expect(formatDaysWaitingLabel(0)).toBe("Sent today");
  });
});