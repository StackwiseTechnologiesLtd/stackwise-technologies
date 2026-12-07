import { describe, expect, it } from "vitest";
import { buildDigestBentoImagesHtml } from "./digest-email-bento";

describe("buildDigestBentoImagesHtml", () => {
  it("builds a hero for one image", () => {
    const html = buildDigestBentoImagesHtml(["https://example.com/a.jpg"]);
    expect(html).toContain("a.jpg");
    expect(html).not.toContain('width="58%"');
  });

  it("builds asymmetric two-up bento", () => {
    const html = buildDigestBentoImagesHtml([
      "https://example.com/a.jpg",
      "https://example.com/b.jpg",
    ]);
    expect(html).toContain('width="62%"');
    expect(html).toContain('width="38%"');
  });

  it("builds hero + stacked pair for three images", () => {
    const html = buildDigestBentoImagesHtml([
      "https://example.com/a.jpg",
      "https://example.com/b.jpg",
      "https://example.com/c.jpg",
    ]);
    expect(html).toContain('width="58%"');
    expect(html).toContain('width="42%"');
    expect(html).toContain('rowspan="2"');
  });
});