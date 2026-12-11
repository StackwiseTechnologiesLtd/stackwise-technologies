import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ops/marc-tools", () => ({
  formatMarcTools: () => "Tools list",
  reportIntegrations: async () => "Integrations\n• Huginn — ready",
}));

vi.mock("@/lib/ops/approvals", () => ({
  listPendingApprovals: vi.fn(async () => []),
}));

vi.mock("@/lib/growth/outreach-run", () => ({
  listFollowUpsDue: vi.fn(async () => []),
}));

vi.mock("@/lib/crm/pipeline-summary", () => ({
  formatMarcPipelineSummary: async () => "*Pipeline* — 2 active opportunities",
}));

describe("handleMarcTurn autonomy intents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const base = {
    isOperator: true,
    operatorsConfigured: true,
    pendingQuestion: null as const,
  };

  it("integration_status", async () => {
    const { handleMarcTurn } = await import("./slack-ops");
    const reply = await handleMarcTurn({ ...base, text: "check integrations" });
    expect(reply.text).toContain("Integrations");
  });

  it("pipeline", async () => {
    const { handleMarcTurn } = await import("./slack-ops");
    const reply = await handleMarcTurn({ ...base, text: "how's the pipeline" });
    expect(reply.text).toContain("Pipeline");
  });

  it("list_tools", async () => {
    const { handleMarcTurn } = await import("./slack-ops");
    const reply = await handleMarcTurn({ ...base, text: "what can you do" });
    expect(reply.text).toBe("Tools list");
  });
});