# Phase A — Stabilize (prod trust)

**Parent:** [PHASE_A_RUNBOOK.md](./PHASE_A_RUNBOOK.md) · [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) Phase A.

**2026-12-14:** Integrations Instagram **6.1–6.4** are ☑ in [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md). Agency **B–G** are ☑. This checklist is what remains for **Phase A** and **Phase 0**.

## Automated / CLI (re-run anytime)

```bash
npm run ops:phase-a-check -- --lint
npm run ops:phase-a-check -- --prod    # webhook + ingest (.env.prod)
npm run check:no-secrets
npm run db:migrate && npm run db:migrate:prod   # 46 migration files
```

| Item | Pass when |
| ---- | --------- |
| **0.T2** / tests | `npm test` green |
| **0.T3** / **A.T4** | `check-no-secrets` exit 0 |
| **0.T4** | `wrangler.jsonc` has empty `vars`; secrets via `cf:secrets` |
| **6.x regression** | `INSTAGRAM_SMOKE_BASE=http://localhost:3000 npm run integrations:instagram:smoke` (optional) |

Instagram deep steps (if re-proving): [INSTAGRAM_PHASE_6_1_MANUAL.md](../integrations/INSTAGRAM_PHASE_6_1_MANUAL.md), [6_2](../integrations/INSTAGRAM_PHASE_6_2_MANUAL.md), [6_3_4](../integrations/INSTAGRAM_PHASE_6_3_4_MANUAL.md).

## Still required for Phase A sign-off

| ID | Action | Pass when |
| -- | ------ | --------- |
| **0.T1** | New agent chat; ask for large unrelated feature | Narrows scope / cites Ponytail |
| **A.T5** | Prod `POST /api/admin/integrations/ingest` with secret | `200`; probe lead in Growth inbox |
| **A.T6** | Connector harvest; sessions on `/admin/integrations` | Active sessions; new signal ≤24h or documented blocker |

**Optional prod spot-check** (already signed under 6.x): **6.1.T4** second-user `GUIDE` comment; **6.3.T3** inbox reply; **6.4.T3** promote to CRM.

### A.T5

1. `npm run cf:secrets` from `.env.prod`
2. `INGEST_URL=https://stackwisetechnologies.com/api/admin/integrations/ingest npm run integrations:smoke`  
   or `scripts/huginn-ingest-smoke.mjs`

### A.T6

```bash
npm run growth:connect
npm run growth:harvest   # or linkedin hiring per policy
```

## Sign-off

When **0.T1–T4** and **A.T4–A.T6** pass, update:

- [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md) — Phase **0** row
- [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) — Phase **A** row

Copy blocks in [PHASE_A_RUNBOOK.md](./PHASE_A_RUNBOOK.md#sign-off-block-copy-when-done) (Instagram rows already ☑).