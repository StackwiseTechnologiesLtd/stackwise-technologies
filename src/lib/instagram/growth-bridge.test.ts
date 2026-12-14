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

vi.mock("@/lib/integrations/repository", () => ({
  recordIntegrationEvent: vi.fn(async () => {}),
}));

vi.mock("@/lib/crm/sync-from-ingest", () => ({
  syncIngestedLeadToCrm: vi.fn(async () => {}),
}));

vi.mock("@/lib/crm/auto-sync", () => ({
  crmAutoPipelineMinScore: () => 40,
}));

describe("bridgeInstagramDeliveryToGrowth", () => {
  beforeEach(() => {
    sqlMock.mockReset();
  });

  it("returns existing lead id when delivery already bridged", async () => {
    sqlMock.mockResolvedValueOnce([{ id: "lead-existing" }]);

    const { bridgeInstagramDeliveryToGrowth } = await import("./growth-bridge");
    const id = await bridgeInstagramDeliveryToGrowth({
      deliveryId: "del-1",
      campaignName: "GUIDE",
      recipientUsername: "fan1",
      recipientIgsid: "igsid-1",
      accountId: "5642a058-c854-4209-9978-7eebc15bf723",
      triggerType: "comment",
    });

    expect(id).toBe("lead-existing");
    expect(sqlMock).toHaveBeenCalledTimes(1);
  });

  it("inserts signal and lead on first send", async () => {
    sqlMock
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ username: "trylooial" }])
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(undefined);

    const { bridgeInstagramDeliveryToGrowth } = await import("./growth-bridge");
    const id = await bridgeInstagramDeliveryToGrowth({
      deliveryId: "del-new",
      campaignName: "6.1 GUIDE",
      recipientUsername: "newfan",
      recipientIgsid: "igsid-2",
      accountId: "5642a058-c854-4209-9978-7eebc15bf723",
      triggerType: "comment",
      mediaId: "18396733540166294",
    });

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(sqlMock).toHaveBeenCalledTimes(4);
  });

  it("reuses existing instagram lead by igsid for inbox bridge", async () => {
    sqlMock.mockResolvedValueOnce([{ id: "lead-igsid" }]);

    const { bridgeInstagramConversationToGrowth } = await import("./growth-bridge");
    const id = await bridgeInstagramConversationToGrowth({
      conversationId: "conv-1",
      accountId: "5642a058-c854-4209-9978-7eebc15bf723",
      participantUsername: "fan1",
      participantIgsid: "igsid-known",
      lastMessagePreview: "Thanks!",
    });

    expect(id).toBe("lead-igsid");
    expect(sqlMock).toHaveBeenCalledTimes(1);
  });
});