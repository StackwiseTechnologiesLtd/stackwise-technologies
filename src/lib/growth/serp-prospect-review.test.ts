import { describe, expect, it } from "vitest";
import { judgeSerpProspectFit } from "@/lib/growth/serp-prospect-review";
import { extractPlausibleEmails } from "@/lib/growth/recipient-email";

describe("serp prospect review", () => {
  it("normalizes percent-encoded emails", () => {
    expect(extractPlausibleEmails("(%20info@boise-dentist.com)")).toContain(
      "info@boise-dentist.com",
    );
  });

  it("skips directories", () => {
    const r = judgeSerpProspectFit({
      url: "https://www.yelp.com/biz/foo",
      weakScore: 40,
      emails: ["a@b.com"],
      textSample: "",
    });
    expect(r.verdict).toBe("skip");
  });
});