import { beforeEach, describe, expect, it, vi } from "vitest";

const sampleSubscription = {
  id: "00000000-0000-4000-8000-000000000088",
  slug: "maint-test",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  status: "DRAFT" as const,
  sentAt: null,
  updatedAt: Date.now(),
  createdAt: Date.now(),
};

vi.mock("@/lib/db/maintenance-subscriptions", () => ({
  getMaintenanceSubscriptionById: vi.fn(async () => sampleSubscription),
  saveMaintenanceSubscription: vi.fn(async (sub: typeof sampleSubscription) => sub),
}));

vi.mock("@/lib/growth/recipient-email", () => ({
  validateRecipientEmail: vi.fn(async () => ({ ok: true })),
}));

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: vi.fn(() => false),
  getSql: vi.fn(),
  asRows: (rows: unknown[]) => rows,
}));

vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: vi.fn(async () => {}),
}));

vi.mock("@/lib/emails/subscriptions", () => ({
  sendMaintenanceSubscriptionEmail: vi.fn(async () => {}),
}));

describe("sendValidatedMaintenanceSubscriptionEmail", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("returns not_found when subscription missing", async () => {
    const db = await import("@/lib/db/maintenance-subscriptions");
    vi.mocked(db.getMaintenanceSubscriptionById).mockResolvedValue(null);
    const { sendValidatedMaintenanceSubscriptionEmail } = await import(
      "./subscription-email-send"
    );
    const result = await sendValidatedMaintenanceSubscriptionEmail(sampleSubscription.id);
    expect(result.outcome).toBe("not_found");
  });

  it("returns invalid_email when validation fails", async () => {
    const db = await import("@/lib/db/maintenance-subscriptions");
    vi.mocked(db.getMaintenanceSubscriptionById).mockResolvedValue(sampleSubscription as never);
    const recipient = await import("@/lib/growth/recipient-email");
    vi.mocked(recipient.validateRecipientEmail).mockResolvedValue({
      ok: false,
      reason: "bad mx",
    });
    const { sendValidatedMaintenanceSubscriptionEmail } = await import(
      "./subscription-email-send"
    );
    const result = await sendValidatedMaintenanceSubscriptionEmail(sampleSubscription.id);
    expect(result).toEqual({ outcome: "invalid_email", reason: "bad mx" });
  });
});