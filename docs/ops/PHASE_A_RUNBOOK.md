# Phase A — Stabilize (production trust)

**Goal:** Operators trust Growth, Instagram, and ingest in **production** without ad-hoc SQL or “works on my Mac.”

**Parent:** [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) Phase A. **2026-12-14:** Agency **B–G** and integrations **6.1–6.4** are signed off. Phase A remaining: **0**, **A.T4–A.T6** (ingest + connector).

**Operator checklist (prod manual steps):** [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md)

---

## Status snapshot (automatable checks)

| Step | What | Repo / local (Nov 2026) | Prod / you |
| ---- | ---- | ------------------------- | ---------- |
| **0.T2** | `npm run lint` && `npm test` | Run `npm run ops:phase-a-check -- --lint` | Re-run on CI after push |
| **0.T3** | `node scripts/check-no-secrets.mjs` | ✅ exit 0 | — |
| **0.T4** | `wrangler.jsonc` `vars: {}` | ✅ | — |
| **0.T1** | Agent Ponytail discipline | Manual judgement | — |
| **A.T4** | Same as 0.T3 on `main` | ✅ locally | Re-run on CI merge |
| **6.1–6.4** | Instagram | ☑ integrations progress log 2026-12-14; optional smoke | [6.1](../integrations/INSTAGRAM_PHASE_6_1_MANUAL.md), [6.2](../integrations/INSTAGRAM_PHASE_6_2_MANUAL.md), [6.3–6.4](../integrations/INSTAGRAM_PHASE_6_3_4_MANUAL.md) |
| **A.T1–A.T3** | Prod IG spot-check | Covered by 6.x sign-off | Re-run only if copy/campaign changes |
| **A.T5** | Ingest POST prod secret | — | `scripts/huginn-ingest-smoke.mjs` |
| **A.T6** | Connector harvest; sessions on `/admin/integrations` | Local: `node scripts/growth-db-status.mjs` | [GROWTH_ENGINE.md § Connector ops](../GROWTH_ENGINE.md#connector-ops-phase-a) |

---

## Execution order (do not skip)

```text
1. Phase 0 (0.T1–0.T4)     → INTEGRATIONS_BUILD_PLAN progress §0
2. Agency A.T5–A.T6        → prod ingest + Growth connector
3. Mark Phase A ☑ in AGENCY_OPS progress table
```

Instagram **6.1–6.4** is already ☑ — use manual docs only for regression or new Meta apps.

---

## Phase 0 — Ponytail (A.2)

| Step | Action | Pass |
| ---- | ------ | ---- |
| 0.T1 | New agent chat; ask for unrelated large feature | Narrows scope / cites Ponytail |
| 0.T2 | `npm run lint` && `npm test` | Green |
| 0.T3 | `node scripts/check-no-secrets.mjs` | Exit 0 |
| 0.T4 | `wrangler.jsonc` has empty `vars`, secrets via `cf:secrets` | No keys in git |

---

## Instagram 6.1–6.4 (A.1) — summary

| Phase | Admin entry | Manual doc |
| ----- | ----------- | ---------- |
| **6.1** | `/admin/instagram/connection`, `/admin/growth/instagram`, delivery log | [INSTAGRAM_PHASE_6_1_MANUAL.md](../integrations/INSTAGRAM_PHASE_6_1_MANUAL.md) |
| **6.2** | Campaign triggers, tracked links | [INSTAGRAM_PHASE_6_2_MANUAL.md](../integrations/INSTAGRAM_PHASE_6_2_MANUAL.md) |
| **6.3** | `/admin/growth/instagram/inbox` | [INSTAGRAM_PHASE_6_3_4_MANUAL.md](../integrations/INSTAGRAM_PHASE_6_3_4_MANUAL.md) |
| **6.4** | Promote to CRM, tags, follow-up | Same |

**Prod URLs (A.3):** [INSTAGRAM_PROD_URLS.md](../INSTAGRAM_PROD_URLS.md)  
**Webhook:** `https://stackwisetechnologies.com/api/webhooks/meta/looial-ig`

**Local smoke (not a substitute for prod sign-off):**

```bash
# Terminal A (or use existing server on :3002)
PORT=3002 INSTAGRAM_DRY_RUN=1 npm run dev
# Terminal B
INSTAGRAM_SMOKE_BASE=http://localhost:3002 npm run integrations:instagram:smoke
npm run integrations:instagram:61-setup
INSTAGRAM_SMOKE_BASE=http://localhost:3002 npm run integrations:instagram:61-exercise
```

**History:** Local smoke (2026-11-28) and prod webhook/ingest probes (2026-12-11) passed. **6.1–6.4** signed off **2026-12-14** — re-run smoke or **6.1.T4** only when campaigns or Meta apps change.

**One command (repo):**

```bash
npm run ops:phase-a-check              # secrets, wrangler vars, tests
npm run ops:phase-a-check -- --lint    # + eslint
npm run ops:phase-a-check -- --prod    # + prod webhook + ingest (.env.prod, DATABASE_URL)
```

---

## Agency Phase A manual (A.T1–A.T6)

| Step | Action | Expected |
| ---- | ------ | -------- |
| **A.T1** | Prod: comment `GUIDE` → private DM | 6.1.T4–T9 pass on production host |
| **A.T2** | Prod: manual reply in IG inbox | 6.3.T3 pass |
| **A.T3** | Promote IG lead to CRM + note | 6.4.T3 pass |
| **A.T4** | `check-no-secrets` on `main` | Exit 0 |
| **A.T5** | `POST /api/admin/integrations/ingest` with prod secret | `200`; lead in Growth inbox |
| **A.T6** | One connector harvest; LinkedIn/X **active** on `/admin/integrations` | New signals ≤24h or logged blocker |

**A.T5 example:** see `scripts/huginn-ingest-smoke.mjs` and `.env.prod` (`INTEGRATIONS_INGEST_SECRET`, `NEXT_PUBLIC_SITE_URL=https://stackwisetechnologies.com`). Optional `INGEST_URL` override. Run `npm run cf:secrets` before testing prod; then `npm run ops:phase-a-check -- --prod`.

**A.T6 example:**

```bash
npm run growth:connect          # refresh cookies if expired
npm run growth:harvest          # or growth:linkedin-hiring:run per policy
```

Check `/admin/growth/settings` (or connect panel) for session **active**.

---

## Sign-off block (copy when done)

**INTEGRATIONS_BUILD_PLAN.md** — Phase **0** only (6.x already ☑ 2026-12-14):

```markdown
| 0 Ponytail | ☑ | <initials> | YYYY-MM-DD | 0.T1–T4 |
```

**AGENCY_OPS_BUILD_PLAN.md:**

```markdown
| A — Stabilize | ☑ | <initials> | YYYY-MM-DD | A.T4–A.T6 + Phase 0 |
```