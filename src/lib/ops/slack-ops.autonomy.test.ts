import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ops/marc-tools", () => ({
  formatMarcTools: () => "Tools list",
  reportIntegrations: async () => "Integrations\n• Huginn — ready",
}));

vi.mock("@/lib/ops/approvals", () => ({
  listPendingApprovals: vi.fn(async () => []),
}));

vi.mock("@/lib/crm/pipeline-summary", () => ({
  formatMarcPipelineSummary: async () => "*Pipeline* — 2 active opportunities",
}));

vi.mock("@/lib/ops/marc-promote-crm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ops/marc-promote-crm")>();
  return {
    ...actual,
    marcPromoteLeadsToCrm: vi.fn(async () => ({
      text: "Promoted *Acme* (72% fit) — New.\nOpen /admin/crm to work the cards.",
      leadIds: ["lead-1"],
    })),
  };
});

vi.mock("@/lib/growth/outreach-run", () => ({
  listFollowUpsDue: vi.fn(async () => []),
  runOutreachCampaign: vi.fn(async () => ({
    items: [{ status: "awaiting_approval" }],
  })),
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

  it("promote_crm without draft", async () => {
    const { handleMarcTurn } = await import("./slack-ops");
    const reply = await handleMarcTurn({ ...base, text: "promote the top fit to CRM" });
    expect(reply.text).toContain("Promoted");
    expect(reply.later).toBeUndefined();
  });

  it("promote_crm with draft runs later", async () => {
    const { handleMarcTurn } = await import("./slack-ops");
    const { runOutreachCampaign } = await import("@/lib/growth/outreach-run");
    const reply = await handleMarcTurn({
      ...base,
      text: "promote the top fit to CRM and draft outreach",
    });
    expect(reply.text).toMatch(/Drafting outreach/);
    expect(reply.later).toBeTypeOf("function");
    const follow = await reply.later!();
    expect(runOutreachCampaign).toHaveBeenCalledWith(
      expect.objectContaining({
        leadIds: ["lead-1"],
        delivery: "approval",
      }),
    );
    expect(follow.text).toMatch(/Drafted 1/);
    expect(follow.asked).toBe("approval");
  });
});