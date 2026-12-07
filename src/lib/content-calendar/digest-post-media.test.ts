import { describe, expect, it } from "vitest";
import { CONTENT_CALENDAR_LINK_TYPE } from "@/lib/content-calendar/media-storage";
import { buildDigestPostMedia } from "./digest-post-media";

describe("buildDigestPostMedia", () => {
  it("uses public image URLs for link assets", () => {
    const png = "https://example.com/hero.png";
    const media = buildDigestPostMedia(
      "post-1",
      [
        {
          id: "a1",
          postId: "post-1",
          contentType: CONTENT_CALENDAR_LINK_TYPE,
          filename: png,
          byteSize: 0,
          sortOrder: 0,
          hasR2: false,
          hasDevBlob: false,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "a2",
          postId: "post-1",
          contentType: CONTENT_CALENDAR_LINK_TYPE,
          filename: "https://docs.example.com/brief",
          byteSize: 0,
          sortOrder: 1,
          hasR2: false,
          hasDevBlob: false,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      "https://stackwisetechnologies.com",
    );
    expect(media.thumbnailUrl).toBe(png);
    expect(media.imageUrls).toEqual([png]);
    expect(media.references).toHaveLength(1);
    expect(media.references[0]?.href).toContain("docs.example.com");
  });
});