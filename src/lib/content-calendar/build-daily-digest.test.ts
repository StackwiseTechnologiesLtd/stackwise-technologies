import { describe, expect, it } from "vitest";
import { CONTENT_CALENDAR_LINK_TYPE } from "@/lib/content-calendar/media-storage";
import { formatDigestForSlack } from "./digest-email-layout";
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
          assets: [],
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
          assets: [],
        },
      ],
    });
    expect(payload.dueToday).toHaveLength(1);
    expect(payload.workToday).toHaveLength(1);
    const mail = formatDigestForEmail(payload);
    expect(mail.subject).toContain("publish");
    expect(mail.bodyText).toContain("Ship today");
    const slack = formatDigestForSlack(payload);
    expect(slack).toContain("Publish today");
    expect(slack).toContain("10:00 LinkedIn");
    expect(slack).toContain("Ship today");
    expect(slack).toContain("https://example.com/admin/content-calendar");
  });

  it("skips prepared (draft) posts in due and upcoming", () => {
    const payload = buildContentDailyDigest({
      today: new Date("2026-12-07T12:00:00"),
      baseUrl: "https://example.com",
      prefs: basePrefs,
      trendingX: [],
      posts: [
        {
          id: "d",
          title: "[dec-plan] Future",
          scheduledOn: "2026-12-07",
          scheduledTime: null,
          channel: "instagram",
          status: "draft",
          script: "Not on calendar yet",
          notes: "",
          accent: "#e85d8a",
          projectId: null,
          createdAt: "2026-11-01T09:00:00.000Z",
          updatedAt: "2026-11-01T09:00:00.000Z",
          assets: [],
        },
      ],
    });
    expect(payload.dueToday).toHaveLength(0);
    expect(payload.upcoming).toHaveLength(0);
  });

  it("includes in progress posts in due today", () => {
    const payload = buildContentDailyDigest({
      today: new Date("2026-12-07T12:00:00"),
      baseUrl: "https://example.com",
      prefs: basePrefs,
      trendingX: [],
      posts: [
        {
          id: "ip",
          title: "WIP slot",
          scheduledOn: "2026-12-07",
          scheduledTime: null,
          channel: "instagram",
          status: "in_progress",
          script: "Filming today",
          notes: "",
          accent: "#e85d8a",
          projectId: null,
          createdAt: "2026-12-01T09:00:00.000Z",
          updatedAt: "2026-12-01T09:00:00.000Z",
          assets: [],
        },
      ],
    });
    expect(payload.dueToday).toHaveLength(1);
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
          assets: [],
        },
      ],
    });
    expect(payload.expiredRecycle).toHaveLength(1);
    const mail = formatDigestForEmail(payload);
    expect(mail.subject).toContain("recycle");
    expect(mail.bodyText).toContain("Still good copy");
  });

  it("embeds image previews and reference links in HTML", () => {
    const imageUrl = "https://images.unsplash.com/photo-test.jpg";
    const payload = buildContentDailyDigest({
      today: new Date("2026-12-07T12:00:00"),
      baseUrl: "https://example.com",
      prefs: basePrefs,
      trendingX: [],
      posts: [
        {
          id: "img",
          title: "Visual post",
          scheduledOn: "2026-12-07",
          scheduledTime: null,
          channel: "instagram",
          status: "scheduled",
          script: "Caption",
          notes: "",
          accent: "#e85d8a",
          projectId: null,
          createdAt: "2026-12-01T09:00:00.000Z",
          updatedAt: "2026-12-01T09:00:00.000Z",
          assets: [
            {
              id: "a1",
              postId: "img",
              contentType: CONTENT_CALENDAR_LINK_TYPE,
              filename: imageUrl,
              byteSize: 0,
              sortOrder: 0,
              hasR2: false,
              hasDevBlob: false,
              createdAt: "2026-12-01T00:00:00.000Z",
            },
            {
              id: "a2",
              postId: "img",
              contentType: CONTENT_CALENDAR_LINK_TYPE,
              filename: "https://notion.so/page",
              byteSize: 0,
              sortOrder: 1,
              hasR2: false,
              hasDevBlob: false,
              createdAt: "2026-12-01T00:00:00.000Z",
            },
          ],
        },
      ],
    });
    const mail = formatDigestForEmail(payload);
    expect(mail.bodyHtml).toContain(imageUrl);
    expect(mail.bodyHtml).toContain("notion.so");
    expect(mail.bodyText).toContain(imageUrl);
  });
});