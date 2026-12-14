import { describe, expect, it } from "vitest";
import { formatCalComSlotsForCopy } from "@/lib/integrations/cal-com";

describe("cal-com helpers", () => {
  it("formats slot hints", () => {
    expect(formatCalComSlotsForCopy(["Mon 1 Jan, 10:00"])).toContain("Next opening");
    expect(formatCalComSlotsForCopy(["a", "b", "c", "d"])).toContain("Next openings");
  });
});