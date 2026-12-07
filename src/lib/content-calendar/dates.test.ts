import { describe, expect, it } from "vitest";
import {
  isoDateFromInstant,
  isoDateLocal,
  monthGridDays,
  rangeForDay,
  rangeForMonth,
  startOfWeek,
  toIsoInstant,
} from "./dates";

describe("content calendar dates", () => {
  it("builds month grid with 35 or 42 cells", () => {
    const feb2026 = new Date(2026, 1, 15);
    const days = monthGridDays(feb2026);
    expect([35, 42]).toContain(days.length);
  });

  it("startOfWeek is Monday for default", () => {
    const wed = new Date(2026, 10, 18);
    const mon = startOfWeek(wed, 1);
    expect(mon.getDay()).toBe(1);
    expect(isoDateLocal(mon)).toBe("2026-11-16");
  });

  it("rangeForMonth covers grid endpoints", () => {
    const cur = new Date(2026, 10, 1);
    const range = rangeForMonth(cur);
    const grid = monthGridDays(cur);
    expect(range.from).toBe(isoDateLocal(grid[0]));
    expect(range.to).toBe(isoDateLocal(grid[grid.length - 1]));
  });

  it("normalizes Date timestamps from the driver", () => {
    const d = new Date("2026-12-07T09:00:00.000Z");
    expect(toIsoInstant(d)).toBe("2026-12-07T09:00:00.000Z");
    expect(isoDateFromInstant(d)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("rangeForDay is a single local date", () => {
    const cur = new Date(2026, 10, 18, 15, 30);
    const range = rangeForDay(cur);
    expect(range.from).toBe("2026-11-18");
    expect(range.to).toBe(range.from);
  });
});