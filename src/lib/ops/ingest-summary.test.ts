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

describe("formatMarcIngestSummary", () => {
  beforeEach(() => {
    sqlMock.mockReset();
    sqlMock.mockResolvedValue([
      {
        lead_source: "huginn",
        event_type: "ingest_ok",
        detail: "Phase A ingest probe",
        created_at: "2025-12-11T03:05:00.000Z",
      },
    ]);
  });

  it("formats recent rows for a source", async () => {
    const { formatMarcIngestSummary } = await import("./ingest-summary");
    const text = await formatMarcIngestSummary("huginn");
    expect(text).toMatch(/Recent Huginn ingests/);
    expect(text).toMatch(/Phase A ingest probe/);
    expect(text).toMatch(/reads only/i);
  });
});