# Phase D — Client delivery portal manual checklist

Parent plan: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (D.1–D.5). Use [phase-c-test-data.mjs](../../scripts/phase-c-test-data.mjs) for a tagged project (`seed` creates won opp + project).

## Test data

```bash
node scripts/phase-c-test-data.mjs seed
# …D.T1–T3…
node scripts/phase-c-test-data.mjs cleanup
```

Portal URLs must stay on `/delivery/...` (not locale-prefixed). Middleware skips i18n redirect for `/delivery`.

## Manual sign-off (D.T1–D.T3)

| ID       | Action                                                                                                   | Pass when                             |
| -------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| **D.T1** | `/admin/projects/{id}` → **Copy link only** invite → open `/delivery/...` (logged out or private window) | Read-only milestones; no admin chrome |
| **D.T2** | Complete or add milestone in admin                                                                       | Portal reflects update after refresh  |
| **D.T3** | Revoke invite in admin                                                                                   | Portal shows inactive message         |

## Sign-off

- **2026-12-14 (agent):** D.T1–D.T3 in Cursor browser; fixed `src/middleware.ts` so `/delivery` is not redirected to `/en/delivery` (was 404). Test data cleaned via `phase-c-test-data.mjs cleanup`.
- Progress log updated in [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md).
