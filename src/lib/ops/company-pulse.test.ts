import { describe, expect, it, vi, beforeEach } from "vitest";

const sqlMock = vi.fn();

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => true,
  getSql: () => sqlMock,
  asRows: <T>(rows: T[]) => rows,
}));

vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: async () => {},
}));

vi.mock("@/lib/ops/approvals", () => ({
  listPendingApprovals: vi.fn(async () => [
    { id: "1", title: "Outreach batch", kind: "outreach_send" },
  ]),
}));

vi.mock("@/lib/growth/outreach-run", () => ({
  listFollowUpsDue: vi.fn(async () => [{ name: "A", subject: "Bump" }]),
}));

vi.mock("@/lib/crm/pipeline-summary", () => ({
  getCrmPipelineSummary: vi.fn(async () => ({
    activeOpportunities: 5,
    newThisWeek: 2,
    byStage: [],
  })),
}));

describe("getCompanyPulse", () => {
  beforeEach(() => {
    sqlMock.mockReset();
    sqlMock
      .mockResolvedValueOnce([{ count: "4" }])
      .mockResolvedValueOnce([{ count: "0" }]);
  });

  it("builds headline from pending work", async () => {
    const { getCompanyPulse } = await import("./company-pulse");
    const pulse = await getCompanyPulse();

    expect(pulse?.pendingApprovals).toBe(1);
    expect(pulse?.followUpsDue).toBe(1);
    expect(pulse?.triageLeads).toBe(4);
    expect(pulse?.headline).toMatch(/waiting on you/);
    expect(pulse?.headline).toMatch(/follow-up/);
  });
});