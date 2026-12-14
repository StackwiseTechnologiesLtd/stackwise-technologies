import type { PaymentLink } from "@/lib/payments/types";

export type OpenInvoiceAgeBucket = "0-7" | "8-30" | "30+";

const OPEN_STATUSES = new Set<PaymentLink["status"]>(["SENT", "PENDING"]);

export function openInvoiceAgeDays(link: PaymentLink, nowMs = Date.now()): number {
  const anchor = link.sentAt ?? link.createdAt;
  const ms = new Date(anchor).getTime();
  if (Number.isNaN(ms)) return 0;
  return (nowMs - ms) / 86_400_000;
}

export function openInvoiceAgeBucket(
  link: PaymentLink,
  nowMs = Date.now(),
): OpenInvoiceAgeBucket | null {
  if (!OPEN_STATUSES.has(link.status)) return null;
  const days = openInvoiceAgeDays(link, nowMs);
  if (days <= 7) return "0-7";
  if (days <= 30) return "8-30";
  return "30+";
}

export function tallyOpenInvoiceAgeBuckets(
  links: PaymentLink[],
  nowMs = Date.now(),
): Record<OpenInvoiceAgeBucket, number> {
  const tally: Record<OpenInvoiceAgeBucket, number> = {
    "0-7": 0,
    "8-30": 0,
    "30+": 0,
  };
  for (const link of links) {
    const bucket = openInvoiceAgeBucket(link, nowMs);
    if (bucket) tally[bucket] += 1;
  }
  return tally;
}

export function matchesOpenInvoiceAgeBucket(
  link: PaymentLink,
  bucket: OpenInvoiceAgeBucket,
  nowMs = Date.now(),
): boolean {
  return openInvoiceAgeBucket(link, nowMs) === bucket;
}