# Marc and the AI company setup

How the **agent layer** (Marc) lines up with integrations and agency ops. For posture and gates, see [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md).

## What is already in the repo

| Surface | Role |
| ------- | ---- |
| `/admin` (`AdminHome`) | Web workspace: chat with Marc, skills, connections (live integration chips) |
| Slack + `marc-socket` Worker | Socket Mode, ~2 min cron, morning drafts, standup, approval pings |
| `src/lib/ops/marc-tools.ts` | Tool registry: **does** / **asks** / **reads** per integration |
| `handleMarcTurn` | Same intents on web (`POST /api/admin/marc`) and Slack |
| `/admin/approvals` | Ask-first sends (outreach, follow-ups, agreements) |
| `/admin/overview` | Passive attention dashboard (not the agent home) |

Marc’s integration report uses `getIntegrationsStatus()` — same data as `GET /api/admin/integrations/status` and the connections row on admin home.

## Foundation before more “act” tools

1. **[INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md)** — Phases 0–5 signed off locally; **Phase 6 (Instagram 6.1–6.4)** still open in prod.
2. **[AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) Phase A** — A.T1–A.T6 (prod IG, secrets, ingest smoke, connector runbook).

Do not promote Instagram or CRM from **reads** to **asks** until Phase A trust checks pass.

## Adding an integration Marc can use

1. Ingest or read path lands data (existing fabric + CRM sync).
2. Add a row to `MARC_TOOLS` with the right **gate**.
3. Wire an intent in `slack-intent.ts` + handler in `slack-ops.ts` (and trace labels in `marc-trace.ts` if needed).
4. If the action is client-visible or spends money, create an **approval** type and route through `/admin/approvals`.
5. Optional: add an app card on `AdminHome` and map `APP_INTEGRATION_SERVICE_ID` for a status chip.

## Suggested promotion order (after Phase A)

1. **CRM reads** — pipeline counts / “new this week” in chat (`how's the pipeline?`).
2. **Operator brief** — `what should I work on today?` (company pulse + suggested order).
3. **Huginn / freehire** — `what came from Huginn recently` / recent ingest log (**reads**).
4. **Instagram reply** — manual reply behind **asks** (6.3 messaging window), after Phase A.

## Manual smoke (Marc)

| Step | Action | Expected |
| ---- | ------ | -------- |
| M.1 | Admin home: “What should I work on today?” | Brief matches company pulse + suggested order |
| M.2 | Admin home: “Check integrations” in Marc chat | Report matches connections chips |
| M.3 | Slack DM Marc: `what can you do` | Grouped does / asks / reads |
| M.4 | Morning cron after 8:00 in `TIMEZONE` | Standup + outreach drafts on Approvals, Slack ping |
| M.5 | Approve a follow-up from Slack `send_followups` or Approvals UI | Send uses company mail; audit row |
| M.6 | Admin home: “Promote top 3 to CRM” (or skill **Promote to CRM**) | CRM cards created; no email sent without Approvals |
| M.7 | “Promote the top fit to CRM and draft outreach” | First reply promotes; `follow` drafts for approval only |
| M.8 | “How’s the agency journey?” | Reach, agreements, won, active projects, due milestones |
| M.9 | “Move \<deal\> to booked” then “Mark \<deal\> as won” | CRM stage + activity; project auto-created on won |
| M.10 | “Complete next milestone for \<client\>” | Milestone `completed_at` set; visible on `/admin/projects` |