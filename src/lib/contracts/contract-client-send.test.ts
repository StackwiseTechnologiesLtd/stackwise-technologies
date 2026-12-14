import { beforeEach, describe, expect, it, vi } from "vitest";

const engagement = {
  id: "00000000-0000-4000-8000-000000000077",
  slug: "swa-test",
  reference: "SWA-TEST123",
  title: "Test",
  documentKind: "MSA" as const,
  customerName: "Ada",
  customerEmail: "ada@example.com",
  companyName: "Ada Co",
  leadId: null,
  servicesBrief: "Build",
  commercialNotes: null,
  bodyMarkdown: "## Terms",
  status: "PENDING_REVIEW" as const,
  generationError: null,
  clientFeedback: null,
  clientFeedbackAt: null,
  sentAt: null,
  acceptedAt: null,
  acceptedByName: null,
  deliveryPhase: null,
  progressHeadline: null,
  progressDetail: null,
  milestones: [],
  documents: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

vi.mock("@/lib/db/contracts", () => ({
  getContractEngagementById: vi.fn(async () => engagement),
  saveContractEngagement: vi.fn(async (e: typeof engagement) => e),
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

vi.mock("@/lib/emails/contracts", () => ({
  sendContractClientEmail: vi.fn(async () => {}),
}));

describe("sendValidatedContractToClient", () => {
  beforeEach(() => {
    vi.resetModules();
    Object.assign(engagement, {
      status: "PENDING_REVIEW",
      sentAt: null,
    });
  });

  it("returns idempotently when already SENT", async () => {
    const sent = { ...engagement, status: "SENT" as const, sentAt: Date.now() };
    const db = await import("@/lib/db/contracts");
    vi.mocked(db.getContractEngagementById).mockResolvedValue(sent as never);
    const { sendValidatedContractToClient } = await import("./contract-client-send");
    const result = await sendValidatedContractToClient(sent.id);
    expect(result.status).toBe("SENT");
    const emails = await import("@/lib/emails/contracts");
    expect(emails.sendContractClientEmail).not.toHaveBeenCalled();
  });
});