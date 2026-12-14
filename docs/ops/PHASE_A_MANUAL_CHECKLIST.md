# Phase A — Your manual checklist (prod)

Use this after `npm run ops:phase-a-check -- --lint` is green. Parent runbook: [PHASE_A_RUNBOOK.md](./PHASE_A_RUNBOOK.md).

**Social deferred:** Instagram § and connector **A.T6** (LinkedIn/X harvest) are **on hold**. Use [AI_COMPANY_ROADMAP.md](./AI_COMPANY_ROADMAP.md) for the active non-social path (Agency B/C/E, ingest **A.T5**, Phase 0).

**Before manual IG:** `npm run ops:phase-a-preflight` — prints active account, GUIDE `media_id`, delivery history, and Growth session status from Neon.

## Already verified (automated / CLI)

| Item | How to re-check |
| ---- | --------------- |
| No secrets in git | `npm run check:no-secrets` |
| Worker vars empty in git | `npm run ops:phase-a-check` |
| Tests | `npm test` |
| Prod webhook verify (6.1.T1) | `npm run integrations:instagram:61-setup` (T1 line) or `ops:phase-a-check -- --prod` |
| Lint | `npm run ops:phase-a-check -- --lint` |

## You must do in prod (blockers)

### Instagram — without a second account (current)

You can still run everything that does **not** require a second Instagram login:

| ID | Action | Pass when |
| -- | ------ | --------- |
| **6.1.T1–T3** | Webhook verify, dry-run admin, delivery log UI | Per `integrations:instagram:61-setup` / runbook |
| **6.1.T5–T9** | Log filters, duplicate skip, inactive campaign, status panel | Per integrations doc |

**Deferred until a test account exists** (collaborator IG, Meta test user, or borrowed account — not a second business login you maintain long-term):

| ID | Action | Pass when |
| -- | ------ | --------- |
| **6.1.T4** | Comment `GUIDE` on live post from **another** IG user (`npm run integrations:instagram:61-setup` prints `media_id`) | Delivery log `queued` → `sent` |

### Instagram — after you have another IG user (optional full 6.1)

Do in order; full steps in [INSTAGRAM_PHASE_6_1_MANUAL.md](../integrations/INSTAGRAM_PHASE_6_1_MANUAL.md) and integrations build plan §6.3–6.4.

| ID | Action | Pass when |
| -- | ------ | --------- |
| **6.1.T4** | (See deferred row above) | Delivery log `queued` → `sent` |
| **6.2.T1–T6** | DM/story triggers, tracked links | Per [6.2 manual](../integrations/INSTAGRAM_PHASE_6_2_MANUAL.md) |
| **6.3.T3** | Manual reply from `/admin/instagram/inbox` inside messaging window | Message shows sent in thread |
| **6.4.T3** | **Promote to CRM** on `/admin/instagram/inbox` (thread header) | New tab opens `/admin/crm/opportunities/:id`; activity note *IG inbox: operator promoted thread to CRM* |

Maps to agency **A.T1–A.T2** once 6.1–6.3 pass; **A.T3** aligns with **6.4** when that milestone ships.

### Ingest (A.T5)

1. Confirm Worker has ingest secret: `npm run cf:secrets` (from `.env.prod`).
2. `npm run ops:phase-a-check -- --prod` **or** `INGEST_URL=https://stackwisetechnologies.com/api/admin/integrations/ingest npm run integrations:smoke`
3. Open Growth inbox — probe lead visible (delete or mark triaged if test noise).

### Connector (A.T6)

```bash
npm run growth:connect    # refresh cookies if needed
npm run growth:harvest    # or linkedin hiring per your policy
```

`/admin/growth/settings` — sessions **active**; new signal within 24h or note blocker in runbook.

### Phase 0 (A.2)

| **0.T1** | Judgement: agents cite Ponytail on scope |
| **0.T4** | Secrets only via `cf:secrets`, not `wrangler.jsonc` |

## Sign-off

When all rows pass, update progress tables in [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md) (0, 6.1–6.4) and [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (Phase A). Copy blocks from [PHASE_A_RUNBOOK.md](./PHASE_A_RUNBOOK.md#sign-off-block-copy-when-done).