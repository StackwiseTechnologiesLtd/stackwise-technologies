import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/growth/recipient-email", () => ({
  validateRecipientEmail: vi.fn(async () => ({ ok: true })),
}));

vi.mock("@/lib/outbound/outreach-dedupe", () => ({
  hasDuplicateOutreachEmailSent: vi.fn(async () => false),
}));

vi.mock("@/lib/emails/sendEmail", () => ({
  sendEmail: vi.fn(async () => true),
}));

describe("trySendGrowthOutreachEmail", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("returns duplicate_skipped when dedupe matches", async () => {
    const dedupe = await import("@/lib/outbound/outreach-dedupe");
    vi.mocked(dedupe.hasDuplicateOutreachEmailSent).mockResolvedValue(true);
    const { trySendGrowthOutreachEmail } = await import("./outreach-send-one");
    const result = await trySendGrowthOutreachEmail({
      recipientEmail: "a@example.com",
      recipientName: "Ada",
      subjectLine: "Hi",
      bodyText: "Body",
    });
    expect(result).toEqual({ outcome: "duplicate_skipped" });
  });
});