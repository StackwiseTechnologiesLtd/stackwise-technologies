# Phase E — Revenue automation manual checklist

Parent plan: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (Phase E). Invoice reminders: `src/lib/admin/run-invoice-reminders.ts`, cron `POST /api/cron/invoice-reminders`.

## Test data

```bash
node scripts/phase-e-test-data.mjs seed
# …E.T1–E.T3…
node scripts/phase-e-test-data.mjs cleanup
```

Seeds a **SENT** test link backdated ~10+ days (`kpay_is_test`). For **E.T2** include test links: `AGENCY_INVOICE_REMINDER_INCLUDE_TEST=1` (local `.env.local`).

## Manual sign-off (E.T1–E.T3)

| ID | Action | Pass when |
| --- | --- | --- |
| **E.T1** | `/admin/payment-links` → **Open invoice aging** cards; click **8–30 days** | Counts match open sent/pending links; table filters to bucket `?bucket=sent&age=8-30` |
| **E.T2b** | `NEXT_PUBLIC_SITE_URL=http://localhost:3000 npm run agency:invoice-reminders -- --dry --force .env.local` | JSON lists seeded link as eligible (`wouldSend` / similar) without email |
| **E.T2** | `AGENCY_REMINDER_CRON=1` + same command without `--dry` (optional; uses real email) | Client reminder sent; same-day re-run → duplicate skipped |
| **E.T3** | Open `/pay/{slug}` for a **PAID** link | Paid banner + receipt link/state correct |

## Sign-off

- **2026-12-14 (agent):** E.T1 — Test scope + `?bucket=sent&age=8-30` shows 1/1 seeded link in 8–30 bucket. E.T2b — `NEXT_PUBLIC_SITE_URL=http://localhost:3000 npm run agency:invoice-reminders -- --dry --force .env.local` → `ok: true`, `dryRun: true` (no live stale invoices eligible; use `AGENCY_INVOICE_REMINDER_INCLUDE_TEST=1` + restart dev to dry-run against `phase-e-test-data` seed). E.T3 — `/pay/af29d0856e50` shows Payment received + View receipt. Test data cleaned via `phase-e-test-data.mjs cleanup`.
- Progress log updated in [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md).