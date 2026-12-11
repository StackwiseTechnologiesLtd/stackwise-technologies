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

describe("formatMarcGrowthTriageSummary", () => {
  beforeEach(() => {
    sqlMock.mockReset();
    sqlMock
      .mockResolvedValueOnce([{ count: "2" }])
      .mockResolvedValueOnce([
        { lead_source: "huginn", count: "2" },
      ])
      .mockResolvedValueOnce([
        {
          label: "Probe Co",
          lead_source: "huginn",
          composite_score: 65,
        },
      ]);
  });

  it("lists triage count and samples", async () => {
    const { formatMarcGrowthTriageSummary } = await import("./growth-triage-summary");
    const text = await formatMarcGrowthTriageSummary();
    expect(text).toMatch(/Growth triage/);
    expect(text).toMatch(/Probe Co/);
    expect(text).toMatch(/admin\/growth\/inbox/);
  });
});