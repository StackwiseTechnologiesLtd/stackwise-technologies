import { describe, expect, it } from "vitest";
import { parseCalComPublicEvent } from "@/lib/booking";

describe("parseCalComPublicEvent", () => {
  it("reads username and slug from default path", () => {
    const parsed = parseCalComPublicEvent();
    expect(parsed.username).toBeTruthy();
    expect(parsed.eventSlug).toBeTruthy();
  });
});