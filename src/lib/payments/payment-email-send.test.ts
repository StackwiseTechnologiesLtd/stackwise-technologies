import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentLink } from "@/lib/payments/types";

vi.mock("@/lib/growth/recipient-email", () => ({
  validateRecipientEmail: vi.fn(async () => ({ ok: true })),
}));

vi.mock("@/lib/db/payment-audit", () => ({
  hasRecentPaymentEmailAudit: vi.fn(async () => false),
}));

vi.mock("@/lib/emails/payments", () => ({
  sendPaymentLinkEmail: vi.fn(async () => {}),
  sendPaymentLinkReminderEmail: vi.fn(async () => {}),
  sendPaymentReceiptEmails: vi.fn(async () => {}),
}));

vi.mock("@/lib/db/payment-links", () => ({
  savePaymentLink: vi.fn(async (link: PaymentLink) => link),
}));

const sampleLink: PaymentLink = {
  id: "00000000-0000-4000-8000-000000000099",
  slug: "inv-test",
  customerName: "Ada",
  customerEmail: "ada@example.com",
  currency: "USD",
  amountUsd: 100,
  amountLocal: 100,
  exchangeRate: 1,
  status: "DRAFT",
  lineItems: [{ name: "Build", quantity: 1, unitPriceUsd: 100 }],
  notes: null,
  kpayPaymentId: null,
  kpayReference: null,
  kpayIsTest: false,
  paystackReference: null,
  gatewayUrl: null,
  allowedPaymentMethods: null,
  invoiceNumber: "INV-1",
  sentAt: null,
  paidAt: null,
  receiptSentAt: null,
  paymentSource: null,
  paymentMethod: null,
  amountReceivedUsd: null,
  amountReceivedLocal: null,
  collectedAt: null,
  paymentReference: null,
  paymentNotes: null,
  contractEngagementId: null,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

describe("sendValidatedPaymentLinkInvoice", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("skips rapid duplicate when audit says recent send", async () => {
    const audit = await import("@/lib/db/payment-audit");
    vi.mocked(audit.hasRecentPaymentEmailAudit).mockResolvedValue(true);
    const { sendValidatedPaymentLinkInvoice } = await import("./payment-email-send");
    const result = await sendValidatedPaymentLinkInvoice(sampleLink);
    expect(result.outcome).toBe("duplicate_skipped");
  });
});