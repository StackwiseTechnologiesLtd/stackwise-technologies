# Company setup runbook (Stackwise operator stack)

One checklist to bring **Marc + admin + production** to a daily operating state. Deep docs: [AI_COMPANY_ROADMAP.md](./AI_COMPANY_ROADMAP.md), [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md), [AUTONOMOUS_OPERATOR.md](./AUTONOMOUS_OPERATOR.md).

**Aligned:** 2026-12-16 — Agency **B–G** and IG **6.x** signed off; **Phase A** + integrations **Phase 0** still open.

**Last automated pass (2026-12-16):** `npm run ops:company-setup` OK · `npm run ops:phase-a-check -- --prod --lint` OK (prod webhook + ingest). **Open before Phase A ☑:** reconnect **@trylooial** OAuth (delivery log shows invalid token) · refresh connector health (`npm run growth:harvest -- x` / `linkedin`, after `growth:connect` if needed) · Phase **0.T1** Ponytail attestation · optional IG **6.1.T4** re-prove after reconnect.

## 1. Local / Neon database

```bash
npm run db:migrate          # 46 SQL files (through 0046_agency_assignees)
npm run db:ping
```

Prod: `npm run db:migrate:prod` after backup policy allows (same 46 files).

## 2. Secrets and deploy

```bash
npm run check:no-secrets
# .env.prod filled — no keys in wrangler.jsonc
npm run cf:secrets
npm run deploy:live
node scripts/sync-cloudflare-env.mjs   # Worker DATABASE_URL + Marc bindings
```

Required env (see [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) env table):

| Variable | Purpose |
| -------- | ------- |
| `DATABASE_URL` | Neon — CRM, Marc, projects, assignees |
| `INTEGRATIONS_INGEST_SECRET` | Huginn / connector ingest |
| `AGENCY_ALERT_EMAILS` | Daily attention digest |
| `AGENCY_REMINDER_CRON=1` | Invoice payment reminders (when ready) |
| `SUPER_ADMIN_USER_IDS` | Slack operator IDs for Marc |
| `MARC_SLACK_TEAM_ID` | Optional — better Slack deep links |
| `NEXT_PUBLIC_SITE_URL` | Pay, delivery portal, email links |

## 3. Marc + Slack

1. Migrations through **0039**+ applied (conversations + dedupe).
2. Marc Worker deployed with Socket Mode app credentials (via secrets sync).
3. Smoke: [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md) **M.11–M.12** + admin **M.1–M.2**.

## 4. Phase A (remaining prod trust)

Follow [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md) — **not** full Instagram re-test unless regressing:

- **A.T5** ingest smoke · **A.T6** connector harvest + active sessions
- **Phase 0** Ponytail row

```bash
npm run ops:phase-a-check -- --prod --lint
npm run ops:phase-a-preflight
INGEST_URL=https://stackwisetechnologies.com/api/admin/integrations/ingest npm run integrations:smoke
npm run growth:connect && npm run growth:harvest
```

## 5. Daily operator automation

```bash
npm run ops:company-setup     # local checks + attention preview (no prod email)
npm run ops:autopilot         # prod checks + agency alert email
npm run agency:alerts:preview
npm run agency:invoice-reminders -- --dry --force
```

Cron on the Growth Mac: see [AUTONOMOUS_OPERATOR.md](./AUTONOMOUS_OPERATOR.md).

## 6. Operating signed-off phases (reference)

Use these in weekly rhythm—not one-time setup:

| Phase | Where | Regression steps |
| ----- | ----- | ---------------- |
| **B–G** | See [AGENCY_PHASE_SIGNOFFS.md](./AGENCY_PHASE_SIGNOFFS.md) | B.T1–G.T4 + seed scripts |

## 7. Progress tables (when tests pass)

- [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md) — Phase **0** (6.x already ☑)
- [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) — Phase **A** (B–G already ☑)