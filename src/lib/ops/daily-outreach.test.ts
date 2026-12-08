import { describe, expect, it } from "vitest";
import {
  DAILY_FRICTION_QUERIES,
  formatDailyOutreach,
  queriesForDay,
  zonedDayKey,
  zonedHour,
} from "@/lib/ops/daily-outreach";

describe("daily outreach", () => {
  it("rotates the morning search by calendar day", () => {
    const first = queriesForDay("2026-12-08");
    const next = queriesForDay("2026-12-09");
    expect(first).toHaveLength(2);
    expect(next).not.toEqual(first);
    expect(DAILY_FRICTION_QUERIES.flat()).toEqual(expect.arrayContaining(first));
  });

  it("uses the agency timezone for the day and the hour", () => {
    const now = new Date("2026-12-08T01:30:00.000Z");
    expect(zonedDayKey(now, "Africa/Nairobi")).toBe("2026-12-08");
    expect(zonedHour(now, "Africa/Nairobi")).toBe(4);
  });

  it("names the friction and waits for a yes", () => {
    const text = formatDailyOutreach([
      {
        name: "Ada",
        company: "Northwind",
        body: "Your enquiry form drops people after the first step. A short diagnostic would show where.",
      },
      {
        name: "Ben",
        company: null,
        body: "The booking page never confirms a time.",
      },
    ]);
    expect(text).toContain("2 outreach drafts");
    expect(text).toContain("Ada · Northwind — Your enquiry form drops people after the first step.");
    expect(text).toContain("Nothing sends until you approve.");
  });

  it("says so when the morning search finds nobody", () => {
    expect(formatDailyOutreach([])).toContain("Nothing was sent.");
  });
});