# Outbound messages — recipient + dedupe

Every client-visible send (email, Instagram Graph, Slack ops posts) must:

1. **Validate the recipient** before calling the vendor API.
2. **Avoid duplicate sends** when webhooks retry, operators double-click, or cron overlaps.

Policy stub: `src/lib/outbound/message-guards.ts`.

## By channel

| Channel | Recipient | Dedupe |
| ------- | --------- | ------ |
| **Growth email** | `trySendGrowthOutreachEmail` → `validateRecipientEmail` | Per-item dedupe (14d, same to/subject/body); approval path uses `claimOutreachItemForSend`; stuck `sending` >15m reset to `awaiting_approval` |
| **Growth immediate / cron follow-ups** | same helper | same dedupe (no SMTP on duplicate) |
| **Payment invoices / receipts / reminder email** | `validatePaymentCustomerEmail` + `payment-email-send.ts` | Atomic `claimPaymentEmailSend` (3m, event-specific); invoice intentional resend via `auditMetadata`; receipt: `receipt_sent_at`; scheduled reminders also `claimPaymentLinkReminder` per `day_key` |
| **Maintenance subscription invite** | `validateRecipientEmail` via `sendValidatedMaintenanceSubscriptionEmail` | Atomic `sent_at` claim on row (+ 3m resend when already sent) |
| **Marc → Slack** | Channel / DM id | `marc_slack_deliveries.dedupe_key` UNIQUE; claim before post |
| **Instagram campaigns** | `validateInstagramRecipient` (IGSID, not self) | UNIQUE `trigger_external_id`; `duplicate` skip; **one `sent` per `(campaign_id, recipient_igsid)`** → `duplicate_recipient` |
| **Instagram manual inbox** | Same as DM | Inbound: UNIQUE `external_message_id`; outbound: `hasRecentDuplicateOutboundMessage` (3 min, same body) → HTTP 409 |
| **Graph send** | Last-line guards in `graph-send.ts` | — |
| **Approvals → outreach email** | `validateRecipientEmail` at send | `claimOutreachItemForSend` (`awaiting_approval` → `sending`); `hasDuplicateOutreachEmailSent` (14d, same to/subject/body) → `duplicate_skipped` |
| **Approvals → contract** | `sendValidatedContractToClient` → `validateRecipientEmail` | Atomic `sent_at` claim before SMTP; idempotent if already `SENT`; rollback on SMTP failure |
| **Approvals → LinkedIn reply** | Non-empty draft + `awaiting_approval` | `approveLinkedInReplyDraftOnce` (paste-only; no second approve) |

## Instagram skip reasons (delivery log)

| `skip_reason` | Meaning |
| ------------- | ------- |
| `invalid_recipient` | Missing/invalid IGSID or comment author |
| `duplicate` | Same Meta trigger id already processed |
| `duplicate_recipient` | Campaign already sent to this IGSID |
| `invalid_message` | Empty template after render |
| `campaign_inactive` | Campaign toggled off |
| `dry_run` | `INSTAGRAM_DRY_RUN=1` |

## Adding a new send path

1. Add recipient validation at the API/worker boundary.
2. Persist a stable idempotency key (or query for prior `sent`) before the vendor call.
3. Document the row in this file.