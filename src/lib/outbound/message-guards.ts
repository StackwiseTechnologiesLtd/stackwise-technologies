/**
 * Outbound message policy (Stackwise):
 * 1. Recipient must be valid before any external send.
 * 2. Never re-send the same payload to the same recipient when a prior send succeeded
 *    (webhook retries, double-clicks, cron overlap).
 *
 * Channel implementations:
 * - Email: `validateRecipientEmail` in growth/recipient-email.ts; outreach dedupes in growth_outreach_items.
 * - Slack (Marc): `claimMarcSlackDelivery` dedupe_key in marc-conversations-repository.ts.
 * - Instagram: `validateInstagramRecipient` + delivery dedupe in lib/instagram/recipient.ts + repository.
 * - Payments: `payment-email-send.ts` + `claimPaymentEmailSend`.
 * - Subscriptions: `subscription-email-send.ts` (atomic `sent_at` on row).
 * - Contracts: `contract-client-send.ts` (atomic `sent_at` + status before client SMTP).
 */

export type OutboundGuardResult =
  | { ok: true }
  | { ok: false; reason: string };