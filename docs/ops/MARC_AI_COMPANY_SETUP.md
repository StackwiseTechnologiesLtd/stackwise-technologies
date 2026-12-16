# Marc and the AI company setup

How the **agent layer** (Marc) lines up with integrations and agency ops. For posture and gates, see [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md). **What to do next (single page):** [AI_COMPANY_ROADMAP.md](./AI_COMPANY_ROADMAP.md).  
**Setup checklist:** [COMPANY_SETUP_RUNBOOK.md](./COMPANY_SETUP_RUNBOOK.md) · `npm run ops:company-setup`.  
For **which third-party to add next** and how CMND repos inform (not replace) our stack, see [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md).

**Boardy-inspired quality bar** (fit blocks, refuse weak queue, roadmap): [MARC_BOARDY_INSPIRATION.md](./MARC_BOARDY_INSPIRATION.md).  
**Cal.com** (Google-backed scheduling, API + MCP): [CAL_COM.md](./CAL_COM.md).  
**Tool contracts** (CMND-style validation before integrations run): [MARC_TOOL_CONTRACTS.md](./MARC_TOOL_CONTRACTS.md).

## What is already in the repo

| Surface | Role |
| ------- | ---- |
| `/admin` (`AdminHome`) | Web workspace: chat with Marc, skills, connections (live integration chips) |
| `/admin/conversations` | Server-backed Marc threads (Slack DMs + admin); **Open Slack** deep link to continue in Slack |
| Slack + `marc-socket` Worker | Socket Mode, ~2 min cron, morning drafts, standup, approval pings |
| `src/lib/ops/marc-tools.ts` | Tool registry: **does** / **asks** / **reads** per integration |
| `handleMarcTurn` | Same intents on web (`POST /api/admin/marc`) and Slack |
| `/admin/approvals` | Ask-first sends (outreach, follow-ups, agreements) |
| `/admin/overview` | Passive attention dashboard (not the agent home) |

Marc’s integration report uses `getIntegrationsStatus()` — same data as `GET /api/admin/integrations/status`, **`/admin/integrations`**, and connection chips on admin home (includes LinkedIn / X platform sessions).

## Slack duplicates and shared history

Outbound Slack posts and inbound Socket Mode events are deduped in Neon (`marc_slack_deliveries.dedupe_key`, unique). Standup, briefs, outreach pings, and operator DMs use stable keys per day/channel. Inbound DMs use Slack `ts` / `client_msg_id` so retries do not run Marc twice.

Message bodies live in `marc_conversations` / `marc_messages`. The Marc Worker and `POST /api/admin/marc` append to the same rows when `DATABASE_URL` is set (local + Worker via `node scripts/sync-cloudflare-env.mjs`).

Optional `MARC_SLACK_TEAM_ID` improves **Open Slack** links from `/admin/conversations`. Run migration **0039** (`npm run db:migrate`) before relying on dedupe in prod.

Sidebar **Agency → Marc chats** lists threads; expand **Slack delivery log** at the bottom to inspect `dedupe_key` rows (`GET /api/admin/marc/deliveries`).

## Foundation before more “act” tools

1. **[INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md)** — Phases **1–5** and **6.1–6.4** signed off (2026-12-14). **Phase 0** row still open (Ponytail + automated discipline).
2. **[AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md)** — **B–G** signed off; **Phase A** remaining: connector cadence (**A.T6**), Phase **0** row; **A.T5** ingest passes `ops:phase-a-check --prod` when `.env.prod` is set.

Do not add new **asks** tools for paused social/harvest tracks until the user reopens them ([AI_COMPANY_ROADMAP.md](./AI_COMPANY_ROADMAP.md)). Revenue and delivery **reads** are in production.

## Adding an integration Marc can use

Full checklist and **one-at-a-time** policy: [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md).

Short path:

1. Ingest or read path lands data (existing fabric + CRM sync).
2. Add a row to `MARC_TOOLS` with the right **gate**.
3. Wire an intent in `slack-intent.ts` + handler in `slack-ops.ts` (and trace labels in `marc-trace.ts` if needed).
4. If the action is client-visible or spends money, create an **approval** type and route through `/admin/approvals`.
5. Optional: add an app card on `AdminHome` and map `APP_INTEGRATION_SERVICE_ID` for a status chip.

Reference implementations for tool/connection UX (local only): `~/Documents/GitHub/cypruscodes/cmnd-ai-api`, `~/Documents/GitHub/cypruscodes/cmnd-ai-ui`.

## Already wired in-repo (examples)

CRM pipeline, agency journey, delivery projects, funnel + agency search, promote/outreach (outreach **asks**), ingest summaries, Instagram status (**reads**). Prefer tuning existing tools over new connectors.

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
| M.11 | DM Marc on Slack, then open `/admin/conversations` | Same thread listed with **Slack** badge; **Open Slack** deep link works |
| M.12 | After 8:00 standup window, trigger `/marc/standup` twice | Only one standup in Slack (dedupe + DO day flag) |
| M.13 | `save focus to diagnostics this month` then *What should I work on today?* | Brief includes Focus; Marc chat facts reference it |
| M.14 | `outreach stats` | 30-day drafted / sent / replied / booked summary |
| M.15 | `cal.com status` / `next slots` (with `CAL_COM_API_KEY`) | Event types or opening times + booking link |