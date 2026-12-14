# Instagram Phase 6 — manual sign-off (6.1–6.4)

Maps to [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md). **Signed 2026-12-14** on production; use this doc for regression or new Meta apps.

**Prod:** [INSTAGRAM_PROD_URLS.md](../INSTAGRAM_PROD_URLS.md) · webhook `https://stackwisetechnologies.com/api/webhooks/meta/looial-ig`

## Prerequisites

- `npm run db:migrate:prod` (migrations `0020`–`0026+`).
- `npm run cf:secrets` (Meta app secret, `INSTAGRAM_*`, `DATABASE_URL`, queue bindings).
- Meta: Instagram product, webhooks + messages; test IG Business/Creator account.
- Admin: `/admin/instagram/connection`, `/admin/growth/instagram`, **Delivery log**, `/admin/growth/instagram/inbox`.

## Quick CLI (local smoke — not a prod substitute)

```bash
PORT=3002 INSTAGRAM_DRY_RUN=1 npm run dev
INSTAGRAM_SMOKE_BASE=http://localhost:3002 npm run integrations:instagram:smoke
npm run integrations:instagram:61-setup
INSTAGRAM_61_MEDIA_ID=<post-id> INSTAGRAM_SMOKE_BASE=http://localhost:3002 npm run integrations:instagram:61-exercise
```

Use port **3002** when **3000** is taken. Dry-run connect token: `fake-token-for-dry-run`.

---

## 6.1 — Comment-to-DM

| ID | Where | Pass criteria |
|----|--------|----------------|
| 6.1.T1 | Meta Webhooks → Verify | `hub.challenge` 200; fields subscribed |
| 6.1.T2 | `/admin/instagram/connection` | App + IG account; token encrypted |
| 6.1.T3 | Campaign on `/admin/growth/instagram` | Active, media id, keyword `GUIDE`, template |
| 6.1.T4 | Second user comments `GUIDE` | Delivery `queued` → `sent` (or `failed` + Meta error) |
| 6.1.T5 | Delivery log filters | Campaign, status, trigger, recipient, times |
| 6.1.T6 | Duplicate keyword/payload | `skipped` + `duplicate` |
| 6.1.T7 | Non-matching comment | No send |
| 6.1.T8 | Deactivate campaign; comment again | `skipped` + `campaign_inactive` |
| 6.1.T9 | Overview / integrations status | `lastWebhookAt` / `lastSendAt` refresh |

---

## 6.2 — Triggers, links, `{username}`

| ID | Action | Pass criteria |
|----|--------|----------------|
| 6.2.T1 | DM keyword `PRICING` | Inbound DM enqueues; delivery `sent` |
| 6.2.T2 | Story reply keyword (if enabled) | Story webhook → send |
| 6.2.T3 | Template `{username}` | DM shows correct handle |
| 6.2.T4 | Tracked URL in DM | `instagram_link_events` row; redirect OK |
| 6.2.T5 | Delivery log | Click count ≥ 1 |
| 6.2.T6 | Burst vs rate policy | `skipped` or retried — no silent drops |

---

## 6.3 — Inbox + manual reply

| ID | Action | Pass when |
| --- | --- | --- |
| 6.3.T1 | Reply to auto-DM in IG app | Inbound row in inbox |
| 6.3.T2 | Open thread | Auto-DM + inbound order |
| 6.3.T3 | Manual reply from admin | Delivered in IG; outbound stored |
| 6.3.T4 | Reply outside messaging window | Clear error / failed row |
| 6.3.T5 | Delivery log → conversation | Same thread for recipient |

---

## 6.4 — Growth/CRM bridge

| ID | Action | Pass when |
| --- | --- | --- |
| 6.4.T1 | Auto-DM or first reply with bridge | `growth_leads` with IG source |
| 6.4.T2 | Growth Inbox IG filter | Lead shows campaign + handle |
| 6.4.T3 | Promote to CRM | Opportunity + activity cites campaign |
| 6.4.T4 | Tag `interested` + filter | Tag persists |
| 6.4.T5 | Follow-up 15m, no reply | One follow-up; log `follow_up` |
| 6.4.T6 | Reply before follow-up | Follow-up `skipped` / `replied` |
| 6.4.T7 | CRM timeline | Promote + optional link-click note |

---

## Progress log (already ☑)

Update rows in `INTEGRATIONS_BUILD_PLAN.md` only when re-proving after campaign or Meta app changes.