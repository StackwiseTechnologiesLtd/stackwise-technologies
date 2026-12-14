# Phase B — Daily ops manual checklist

Parent plan: [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) (B.1–B.7). Run after `npm run db:migrate` and admin login.

## Automated / CLI

| Item | Command |
| ---- | ------- |
| Unit tests | `npm test` |
| Attention preview (no email) | `npm run agency:alerts:preview` |
| Send digest (prod cron) | `node scripts/agency-alerts.mjs .env.prod` |
| Cron HTTP | `POST /api/cron/agency-alerts` with `Authorization: Bearer <AGENCY_ALERT_CRON_SECRET>` |

Env: `AGENCY_ALERT_EMAILS` (or `ADMIN_NOTIFY_EMAILS`), optional `AGENCY_ALERT_THRESHOLDS` JSON, e.g. `{"triageLeadsMin":12,"instagramFailedMin":3}`.

## Manual sign-off (B.T1–B.T5)

| ID | Action | Pass when |
| -- | ------ | --------- |
| **B.T1** | `/admin/crm` → open opportunity → **Tasks**: add with due date, mark done | Task persists on reload |
| **B.T2** | Saved view **High fit**; optional **Channel** filter (URL `?view=high_fit&leadSource=huginn`) | List matches fit bar + filter |
| **B.T3** | Set `AGENCY_ALERT_THRESHOLDS` so triage item appears; run `agency:alerts` or cron | Email lists inbox link |
| **B.T3b** | `GET /api/admin/agency/attention` or preview script | Same items as Overview **Due soon** |
| **B.T4** | Compare Overview urgent count vs attention API | Same rules (shared `buildAgencyAttentionItems`) |
| **B.T5** | Board card **Stage** dropdown (or record modal) | Stage updates; Growth `pipeline_status` stays in sync |

## Sign-off

- **2026-12-14 (agent):** B.T1–B.T2, B.T5 exercised in Cursor browser with `scripts/phase-b-test-data.mjs` seed/cleanup; B.T3b/B.T4 — Due soon panel **1–3 of 3** matches `GET /api/admin/agency/attention` (`items.length === 3`, `wouldSendEmail: true`). B.T3 live email not sent this session.
- Progress log updated in [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md).