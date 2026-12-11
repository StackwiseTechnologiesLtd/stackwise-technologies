import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => false,
  getSql: () => async () => [],
  asRows: <T>(rows: T[]) => rows,
}));

vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: vi.fn(async () => undefined),
}));

describe("marc conversations repository", () => {
  it("allows inbound when database is not configured (dev fallback)", async () => {
    const { claimInboundSlackMessage } = await import("@/lib/ops/marc-conversations-repository");
    expect(
      await claimInboundSlackMessage({
        channelId: "D123",
        messageTs: "1234.5678",
      }),
    ).toBe(true);
  });

  it("builds slack deep link", async () => {
    const { slackDeepLink } = await import("@/lib/ops/marc-conversations-repository");
    expect(slackDeepLink("DABC")).toContain("channel=DABC");
  });
});