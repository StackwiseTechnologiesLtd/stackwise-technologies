# Agency phases B–G — sign-off and regression

Signed **2026-12-14**. Authoritative progress table: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md). Open work: [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md).

## B — Daily ops

**CLI:** `npm test`, `npm run agency:alerts:preview`, `node scripts/agency-alerts.mjs .env.prod`, cron `POST /api/cron/agency-alerts` (`AGENCY_ALERT_CRON_SECRET`).

| ID | Surface | Pass when |
| -- | ------- | --------- |
| B.T1 | CRM opportunity tasks | Add/done persists |
| B.T2 | Saved view **High fit** (+ optional channel filter) | Filters match |
| B.T3 | Alert thresholds + `agency:alerts` or cron | Email lists inbox link |
| B.T3b | `GET /api/admin/agency/attention` / preview script | Matches Overview **Due soon** |
| B.T4 | Overview urgent vs attention API | Shared `buildAgencyAttentionItems` |
| B.T5 | Board stage dropdown | Stage updates; Growth `pipeline_status` sync |

**Notes:** B.T1–T2, T5 with `scripts/phase-b-test-data.mjs`; B.T3b/T4 verified (`items.length === 3`).

## C — Projects

```bash
node scripts/phase-c-test-data.mjs seed   # cleanup when done
```

| ID | Pass when |
| -- | --------- |
| C.T1 | Won opp → delivery project link |
| C.T2 | Milestone due ≤14d → Overview **Delivery** |
| C.T3 | Complete milestone → drops from Overview |
| C.T4 | Payment link on project navigates |

## D — Client portal

Uses same `phase-c-test-data.mjs`. Portal URLs stay `/delivery/...` (middleware skips locale redirect).

| ID | Pass when |
| -- | --------- |
| D.T1 | Invite link → read-only portal, no admin chrome |
| D.T2 | Admin milestone change → portal refresh |
| D.T3 | Revoke invite → inactive message |

**Notes:** `src/middleware.ts` bypass for `/delivery` (no `/en/delivery` 404).

## E — Revenue

```bash
node scripts/phase-e-test-data.mjs seed
# E.T2 dry: NEXT_PUBLIC_SITE_URL=http://localhost:3000 npm run agency:invoice-reminders -- --dry --force .env.local
# Optional test links: AGENCY_INVOICE_REMINDER_INCLUDE_TEST=1
```

| ID | Pass when |
| -- | --------- |
| E.T1 | `/admin/payment-links` aging cards + `?bucket=sent&age=8-30` |
| E.T2b | Dry reminder run lists eligible without send |
| E.T3 | Paid `/pay/{slug}` → receipt |

## F — Search + funnel

```bash
node scripts/phase-f-test-data.mjs seed
```

| ID | Pass when |
| -- | --------- |
| F.T1 | `GET /api/admin/search?q=…` → CRM + payment_link hits |
| F.T2 | `/admin/funnel` active pipeline = stage sum |
| F.T3 | Funnel CSV export |

## G — RBAC

`/admin/members` — [ADMIN_MEMBERS.md](../engineering/ADMIN_MEMBERS.md). Migration `0046_agency_assignees.sql`.

| ID | Pass when |
| -- | --------- |
| G.T1 | Sales / Finance role presets → expected scopes |
| G.T2 | Scoped member: forbidden routes **403** / redirect |
| G.T3 | **Assign to me** + **Assigned to me** on CRM/projects |
| G.T4 | Stage change activity shows `actor_email` |