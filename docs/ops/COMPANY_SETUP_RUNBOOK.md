# Company setup runbook (Stackwise operator stack)

One checklist to bring **Marc + admin + production** to a daily operating state. Deep docs: [AI_COMPANY_ROADMAP.md](./AI_COMPANY_ROADMAP.md), [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md), [AUTONOMOUS_OPERATOR.md](./AUTONOMOUS_OPERATOR.md).

## 1. Local / Neon database

```bash
npm run db:migrate          # through 0042 (Marc, reminders, delivery portal)
npm run db:ping
```

Prod: `npm run db:migrate:prod` after backup policy allows.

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
| `DATABASE_URL` | Neon — CRM, Marc conversations, projects |
| `INTEGRATIONS_INGEST_SECRET` | Huginn / connector ingest |
| `AGENCY_ALERT_EMAILS` | Daily attention digest |
| `AGENCY_REMINDER_CRON=1` | Invoice payment reminders |
| `SUPER_ADMIN_USER_IDS` | Slack operator IDs for Marc |
| `MARC_SLACK_TEAM_ID` | Optional — better Slack deep links |
| `NEXT_PUBLIC_SITE_URL` | Pay, delivery portal, email links |

## 3. Marc + Slack

1. Migration **0039** applied (conversations + dedupe).
2. Marc Worker deployed with Socket Mode app credentials (via secrets sync).
3. Smoke: [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md) **M.11–M.12** + admin **M.1–M.2**.

## 4. Phase A (prod trust) — without a second Instagram account

Follow [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md):

- **6.1.T1–T3, T5–T9** + ingest **A.T5** + connector **A.T6** can proceed now.
- **6.1.T4** deferred until any *other* IG user can comment on the guide post.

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

## 6. Revenue (Phase E sign-off)

| Step | Command / action |
| ---- | ---------------- |
| Aging | `/admin/payment-links?bucket=sent&stale=7` |
| Reminders | `AGENCY_REMINDER_CRON=1` · migrate **0041** · **E.T2** |
| Client pay | **E.T3** — paid banner + receipt on `/pay/[slug]` |
| Resend | Invoice detail → **Resend invoice email**; access log shows `INVOICE_EMAIL_SENT` |
| Agreements | `/admin/contracts?bucket=awaiting&stale=14` when Overview flags 14d+ |

## 7. Delivery (Phase D sign-off)

| Step | Action |
| ---- | ------ |
| **D.T1** | `/admin/projects/[id]` → **Client delivery portal** → email invite |
| **D.T2** | Open `/delivery/[token]` — milestones read-only; complete one in admin → refreshes |
| **D.T3** | Revoke invite → portal shows inactive message |

## 8. Search + funnel (Phase F sign-off)

| Step | Action |
| ---- | ------ |
| **F.T1** | Marc: `search agency for <name>` — CRM + invoice links in reply |
| **F.T2** | `/admin/funnel` — stage rows sum to active pipeline |
| **F.T3** | Export CSV from funnel page |

## 9. Sign-off tables

When manual rows pass, update:

- [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md) — Phase 0, 6.x
- [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) — Progress log A–E