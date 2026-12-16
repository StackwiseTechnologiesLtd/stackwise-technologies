import { describe, expect, it } from "vitest";
import { assessWebsiteWeakness } from "@/lib/growth/website-weakness";

describe("assessWebsiteWeakness", () => {
  it("flags builder hosts and thin copy", () => {
    const result = assessWebsiteWeakness({
      url: "https://acme.wixsite.com/mysite",
      title: "Home",
      description: "",
      markdown: "Welcome to our site.",
    });
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(result.signals).toContain("builder_host");
  });

  it("scores stronger sites lower", () => {
    const result = assessWebsiteWeakness({
      url: "https://example.com/services",
      title: "Commercial HVAC — Example Co",
      description: "Licensed commercial HVAC installation and service across Ohio since 2012.",
      markdown: "a".repeat(1200),
    });
    expect(result.score).toBeLessThan(30);
  });
});