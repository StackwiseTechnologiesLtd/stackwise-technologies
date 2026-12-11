import { beforeEach, describe, expect, it, vi } from "vitest";

const sqlMock = vi.fn();

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => true,
  getSql: () => sqlMock,
  asRows: <T>(rows: T[]) => rows,
}));

vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: async () => {},
}));

describe("pipeline summary", () => {
  beforeEach(() => {
    sqlMock.mockReset();
  });

  it("formatMarcPipelineSummary includes stage lines", async () => {
    sqlMock
      .mockResolvedValueOnce([
        { stage: "new", count: "2" },
        { stage: "outreach", count: "1" },
      ])
      .mockResolvedValueOnce([{ count: "1" }]);

    const { formatMarcPipelineSummary } = await import("./pipeline-summary");
    const text = await formatMarcPipelineSummary();
    expect(text).toContain("*Pipeline*");
    expect(text).toContain("New: 2");
    expect(text).toContain("Outreach: 1");
  });

  it("formatMarcPipelineSummary handles empty pipeline", async () => {
    sqlMock.mockResolvedValueOnce([]).mockResolvedValueOnce([{ count: "0" }]);

    const { formatMarcPipelineSummary } = await import("./pipeline-summary");
    const text = await formatMarcPipelineSummary();
    expect(text).toContain("empty");
  });
});