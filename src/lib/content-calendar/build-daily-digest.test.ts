import { describe, expect, it } from "vitest";
import { buildContentDailyDigest, formatDigestForEmail } from "./build-daily-digest";
import type { ContentCalendarDigestPrefs } from "./digest-prefs-repository";

const basePrefs: ContentCalendarDigestPrefs = {
  email: "daniel@example.com",
  dailyDigestEnabled: true,
  includeLinkedin: true,
  includeX: true,
  includeTrendingX: true,
  includeExpiredRecycle: true,
  lookAheadDays: 7,
  expiredLookbackDays: 60,
  lastSentAt: null,
  updatedAt: new Date().toISOString(),
};

describe("content daily digest", () => {
  it("groups due today and work today", () => {
    const payload = buildContentDailyDigest({
      today: new Date("2026-12-07T12:00:00"),
      baseUrl: "https://example.com",
      prefs: basePrefs,
      trendingX: [],
      posts: [
        {
          id: "1",
          title: "[daniel-li] Due",
          scheduledOn: "2026-12-07",
          scheduledTime: "10:00",
          channel: "linkedin",
          status: "scheduled",
          script: "Ship today",
          notes: "",
          accent: "#0a66c2",
          projectId: null,
          createdAt: "2026-12-01T09:00:00.000Z",
          updatedAt: "2026-12-01T09:00:00.000Z",
        },
        {
          id: "2",
          title: "[daniel-x] Work",
          scheduledOn: "2026-12-10",
          scheduledTime: "09:30",
          channel: "x",
          status: "scheduled",
          script: "Draft thread",
          notes: "",
          accent: "#000",
          projectId: null,
          createdAt: "2026-12-07T09:00:00.000Z",
          updatedAt: "2026-12-07T09:00:00.000Z",
        },
      ],
    });
    expect(payload.dueToday).toHaveLength(1);
    expect(payload.workToday).toHaveLength(1);
    const mail = formatDigestForEmail(payload);
    expect(mail.subject).toContain("publish");
    expect(mail.bodyText).toContain("Ship today");
  });

  it("lists expired posts for recycle", () => {
    const payload = buildContentDailyDigest({
      today: new Date("2026-12-07T12:00:00"),
      baseUrl: "https://example.com",
      prefs: basePrefs,
      trendingX: [],
      posts: [
        {
          id: "x",
          title: "[daniel-li] Old",
          scheduledOn: "2026-12-03",
          scheduledTime: "10:00",
          channel: "linkedin",
          status: "scheduled",
          script: "Still good copy",
          notes: "",
          accent: "#0a66c2",
          projectId: null,
          createdAt: "2026-11-20T09:00:00.000Z",
          updatedAt: "2026-11-20T09:00:00.000Z",
        },
      ],
    });
    expect(payload.expiredRecycle).toHaveLength(1);
    const mail = formatDigestForEmail(payload);
    expect(mail.subject).toContain("recycle");
    expect(mail.bodyText).toContain("Still good copy");
  });
});