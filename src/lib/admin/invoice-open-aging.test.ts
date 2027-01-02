import { describe, expect, it } from "vitest";
import {
  matchesOpenInvoiceAgeBucket,
  openInvoiceAgeBucket,
  tallyOpenInvoiceAgeBuckets,
} from "@/lib/admin/invoice-open-aging";
import type { PaymentLink } from "@/lib/payments/types";

function link(partial: Partial<PaymentLink> & Pick<PaymentLink, "status">): PaymentLink {
  const now = Date.parse("2026-01-15T12:00:00.000Z");
  return {
    id: "id",
    slug: "slug",
    customerName: "Test",
    customerEmail: "t@example.invalid",
    currency: "USD",
    amountUsd: 100,
    amountLocal: 100,
    exchangeRate: 1,
    lineItems: [],
    notes: null,
    kpayPaymentId: null,
    kpayReference: null,
    kpayIsTest: false,
    paystackReference: null,
    gatewayUrl: null,
    allowedPaymentMethods: "BOTH",
    invoiceNumber: "INV-1",
    sentAt: now,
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
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

describe("invoice open aging", () => {
  const nowMs = new Date("2026-01-20T12:00:00.000Z").getTime();

  it("buckets sent links by days open", () => {
    const sent3d = link({
      status: "SENT",
      sentAt: Date.parse("2026-01-17T12:00:00.000Z"),
    });
    const sent10d = link({
      status: "SENT",
      sentAt: Date.parse("2026-01-10T12:00:00.000Z"),
    });
    const sent40d = link({
      status: "SENT",
      sentAt: Date.parse("2025-12-11T12:00:00.000Z"),
    });
    expect(openInvoiceAgeBucket(sent3d, nowMs)).toBe("0-7");
    expect(openInvoiceAgeBucket(sent10d, nowMs)).toBe("8-30");
    expect(openInvoiceAgeBucket(sent40d, nowMs)).toBe("30+");
    expect(
      tallyOpenInvoiceAgeBuckets([sent3d, sent10d, sent40d, link({ status: "PAID" })], nowMs),
    ).toEqual({ "0-7": 1, "8-30": 1, "30+": 1 });
    expect(matchesOpenInvoiceAgeBucket(sent10d, "8-30", nowMs)).toBe(true);
  });
});