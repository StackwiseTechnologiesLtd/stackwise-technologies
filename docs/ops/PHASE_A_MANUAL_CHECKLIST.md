# Phase A — Stabilize (production trust)

**Goal:** Operators trust Growth, Instagram, and ingest in **production** without ad-hoc SQL.

**Parent:** [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) Phase A. **2026-12-14:** Instagram **6.1–6.4** ☑; agency **B–G** ☑ ([AGENCY_PHASE_SIGNOFFS.md](./AGENCY_PHASE_SIGNOFFS.md)). **Open:** Phase **0**, **A.T4–A.T6** (ingest + connector).

## Automated / CLI

```bash
npm run ops:phase-a-check              # secrets, wrangler vars, tests
npm run ops:phase-a-check -- --lint
npm run ops:phase-a-check -- --prod    # + prod webhook + ingest (.env.prod)
npm run check:no-secrets
npm run db:migrate && npm run db:migrate:prod   # 46 migration files
```

| Item | Pass when |
| ---- | --------- |
| **0.T2** / tests | `npm test` green |
| **0.T3** / **A.T4** | `check-no-secrets` exit 0 |
| **0.T4** | `wrangler.jsonc` `vars` — non-secrets only (e.g. Cal.com expiry); keys via `cf:secrets` |
| **6.x regression** | `INSTAGRAM_SMOKE_BASE=http://localhost:3000 npm run integrations:instagram:smoke` (optional) |

Instagram regression steps: [INSTAGRAM_PHASE_6_MANUAL.md](../integrations/INSTAGRAM_PHASE_6_MANUAL.md).

## Execution order

```text
1. Phase 0 (0.T1–0.T4)     → INTEGRATIONS_BUILD_PLAN progress §0
2. Agency A.T5–A.T6        → prod ingest + Growth connector
3. Mark Phase A ☑ in AGENCY_OPS progress table
```

## Phase 0 — Ponytail

| Step | Action | Pass |
| ---- | ------ | ---- |
| 0.T1 | New agent chat; ask for unrelated large feature | Narrows scope / cites Ponytail |
| 0.T2 | `npm run lint` && `npm test` | Green |
| 0.T3 | `node scripts/check-no-secrets.mjs` | Exit 0 |
| 0.T4 | `wrangler.jsonc` has no secrets in `vars` | `ops:phase-a-check` wrangler step OK |

## Agency A.T1–A.T6

| Step | Action | Expected |
| ---- | ------ | -------- |
| **A.T1** | Prod: comment `GUIDE` → private DM | 6.1.T4–T9 on production host |
| **A.T2** | Prod: manual reply in IG inbox | 6.3.T3 pass |
| **A.T3** | Promote IG lead to CRM | 6.4.T3 pass |
| **A.T4** | `check-no-secrets` on `main` | Exit 0 |
| **A.T5** | `POST /api/admin/integrations/ingest` with prod secret | `200`; lead in Growth inbox |
| **A.T6** | Connector harvest; sessions on `/admin/integrations` | New signals ≤24h or logged blocker |

**A.T5:**

1. `npm run cf:secrets` from `.env.prod`
2. `INGEST_URL=https://stackwisetechnologies.com/api/admin/integrations/ingest npm run integrations:smoke` or `scripts/huginn-ingest-smoke.mjs`

**A.T6:** `npm run growth:connect`, `npm run growth:harvest` — [GROWTH_ENGINE.md § Connector ops](../GROWTH_ENGINE.md#connector-ops-phase-a).

## Sign-off (when done)

**INTEGRATIONS_BUILD_PLAN.md** — Phase **0**:

```markdown
| 0 Ponytail | ☑ | <initials> | YYYY-MM-DD | 0.T1–T4 |
```

**AGENCY_OPS_BUILD_PLAN.md:**

```markdown
| A — Stabilize | ☑ | <initials> | YYYY-MM-DD | A.T4–A.T6 + Phase 0 |
```