# Phase F — Search + funnel reporting manual checklist

Parent plan: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (Phase F). Search API: `GET /api/admin/search?q=`. Funnel: `/admin/funnel`, `GET /api/admin/funnel/export`.

## Test data

```bash
node scripts/phase-f-test-data.mjs seed
# …F.T1…
node scripts/phase-f-test-data.mjs cleanup
```

Seeds CRM opportunity + payment link for customer **Orion Retail** (tag `[PHASE_F_TEST]`).

## Manual sign-off (F.T1–F.T3)

| ID | Action | Pass when |
| --- | --- | --- |
| **F.T1** | Marc: `search agency for Orion Retail` **or** (logged in) `GET /api/admin/search?q=Orion+Retail` | At least one **opportunity** and **payment_link** hit with `/admin/crm/...` and `/admin/payment-links/...` URLs |
| **F.T2** | `/admin/funnel` — 30d view | **Active pipeline** equals sum of stage **Active** columns (excludes lost / not a fit); sources section lists `lead_source` |
| **F.T3** | **Export CSV** on funnel page (or `GET /api/admin/funnel/export?days=30`) | CSV has `active_total`, stage rows, and source rows |

## Sign-off

- **2026-12-14 (agent):** F.T1 — API returned 2 hits (CRM + payment link) for seeded query. F.T2 — `activeTotal` 14 = stage sum 14 on funnel UI. F.T3 — export CSV headers + stage/source rows verified. Test data cleaned via `phase-f-test-data.mjs cleanup`.
- Progress log updated in [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md).