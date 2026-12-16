import { describe, expect, it } from "vitest";
import {
  appendRecycleNote,
  daysOverdue,
  isExpiredContentPost,
  recycleScheduleDates,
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
    expect(
      isExpiredContentPost({ scheduledOn: "2026-12-01", status: "draft" }, "2026-12-07"),
    ).toBe(false);
    expect(
      isExpiredContentPost({ scheduledOn: "2026-12-01", status: "in_progress" }, "2026-12-07"),
    ).toBe(true);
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

  it("staggers recycle dates from an anchor", () => {
    const map = recycleScheduleDates(
      [
        { id: "b", scheduledOn: "2026-12-03" },
        { id: "a", scheduledOn: "2026-12-01" },
        { id: "c", scheduledOn: "2026-12-05" },
      ],
      "2026-12-07",
    );
    expect(map.get("a")).toBe("2026-12-07");
    expect(map.get("b")).toBe("2026-12-09");
    expect(map.get("c")).toBe("2026-12-11");
  });
});