import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/integrations/repository", () => ({
  getIntegrationsStatus: vi.fn(async () => ({
    services: [
      {
        id: "instagram",
        label: "Instagram DM",
        configured: true,
        lastSuccessAt: new Date("2026-03-10T14:30:00.000Z"),
      },
    ],
  })),
}));

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => true,
  getSql: () => async () => [{ count: "0" }],
  asRows: <T>(rows: T[]) => rows,
}));

vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: vi.fn(async () => undefined),
}));

describe("formatMarcInstagramStatus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("formats last success when Neon returns a Date", async () => {
    const { formatMarcInstagramStatus } = await import("./instagram-marc-summary");
    const text = await formatMarcInstagramStatus();
    expect(text).toMatch(/Last successful send: 2026-03-10 14:30/);
    expect(text).toMatch(/\*Instagram\*/);
  });
});