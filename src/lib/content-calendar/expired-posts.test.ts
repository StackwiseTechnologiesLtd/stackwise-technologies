import { describe, expect, it } from "vitest";
import {
  appendRecycleNote,
  daysOverdue,
  isExpiredContentPost,
  suggestRecycleDate,
} from "./expired-posts";

describe("expired content posts", () => {
  it("flags unpublished past-due posts", () => {
    expect(
      isExpiredContentPost({ scheduledOn: "2026-12-01", status: "scheduled" }, "2026-12-07"),
    ).toBe(true);
    expect(
      isExpiredContentPost({ scheduledOn: "2026-12-01", status: "published" }, "2026-12-07"),
    ).toBe(false);
    expect(
      isExpiredContentPost({ scheduledOn: "2026-12-08", status: "scheduled" }, "2026-12-07"),
    ).toBe(false);
  });

  it("computes days overdue", () => {
    expect(daysOverdue("2026-12-05", "2026-12-07")).toBe(2);
  });

  it("appends recycle note once", () => {
    const next = appendRecycleNote("", "2026-12-01", "2026-12-07");
    expect(next).toContain("[recycled]");
    expect(appendRecycleNote(next, "2026-12-01", "2026-12-07")).toBe(next);
  });

  it("suggests today as recycle date", () => {
    expect(suggestRecycleDate(new Date(2026, 11, 7))).toBe("2026-12-07");
  });
});