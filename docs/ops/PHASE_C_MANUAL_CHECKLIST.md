# Phase C — Projects manual checklist

Parent plan: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (C.1–C.6). Run after `npm run db:migrate` and admin login.

## Test data (local)

```bash
node scripts/phase-c-test-data.mjs seed
# …manual steps…
node scripts/phase-c-test-data.mjs cleanup
```

Seed creates a **won** opportunity, **active** project, and **payment_link_id** (reuses latest payment link or creates a tagged test link).

## Manual sign-off (C.T1–C.T4)

| ID | Action | Pass when |
| -- | ------ | --------- |
| **C.T1** | `/admin/crm` → open `[PHASE_C_TEST]` opp → stage **Won** (or use seeded won row) | Delivery project link appears (auto `ensureProjectFromOpportunity`) |
| **C.T2** | `/admin/projects/{id}` → add milestone due ≤14d | Row appears on Overview **Delivery** panel |
| **C.T3** | Mark milestone complete on project detail | `completed_at` set; drops from Overview Delivery |
| **C.T4** | Project linked to payment link (if set) | Links on detail navigate correctly |

## Sign-off

- **2026-12-14 (agent):** C.T1–C.T4 in Cursor browser with `scripts/phase-c-test-data.mjs` seed/cleanup. Payment link opens `/admin/payment-links/{id}`.
- Progress log updated in [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md).