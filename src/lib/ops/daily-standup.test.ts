import { describe, expect, it } from "vitest";
import { formatDailyStandup, zonedDayStart } from "@/lib/ops/daily-standup";
import { classifyMarcIntent } from "@/lib/ops/slack-intent";

describe("daily standup", () => {
  it("anchors midnight to the agency timezone", () => {
    const start = zonedDayStart(new Date("2026-12-08T01:30:00.000Z"), "Africa/Nairobi");
    expect(start.toISOString()).toBe("2026-12-07T21:00:00.000Z");
  });

  it("lists the day's counts in plain lines", () => {
    const text = formatDailyStandup({
      leads: 3,
      drafted: 2,
      sent: 1,
      followUps: 0,
      replies: 1,
      approved: 1,
      waiting: 0,
    });
    expect(text).toContain("3 new leads");
    expect(text).toContain("1 email sent");
    expect(text).toContain("Nothing is waiting on you.");
  });
});

describe("discover and standup intents", () => {
  it("hears a request to find leads or close the day", () => {
    expect(classifyMarcIntent("find leads")).toEqual({ type: "discover" });
    expect(classifyMarcIntent("standup")).toEqual({ type: "standup" });
    expect(classifyMarcIntent("what did we do today")).toEqual({ type: "standup" });
  });
});
