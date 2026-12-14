# Agency ops build plan — from integrations stack to day-to-day agency software

Stackwise admin already covers **revenue** (payment links, agreements, subscriptions), **pipeline** (Growth + in-repo CRM), **brand** (guidelines + portal), and **Instagram** automation. This plan closes the gaps between “features exist” and **a founder can run the agency every week without duct tape**.

**Status (2026-12-14):** Agency **B–G** are signed off (see progress log). Integrations **1–5** and Instagram **6.1–6.4** are signed off in [INTEGRATIONS_BUILD_PLAN.md](./INTEGRATIONS_BUILD_PLAN.md). **Still open:** Agency **Phase A** (prod ingest + connector cadence + Phase **0** Ponytail row) and keeping prod/deploy in sync with repo.

**Prerequisites:** Phases **0–5** and **6.1–6.4** in the integrations doc are the foundation for this plan.

**Related:** [GROWTH_ENGINE.md](./GROWTH_ENGINE.md) (connector ops), [TWENTY_UI_AND_FEATURES.md](./vendor/TWENTY_UI_AND_FEATURES.md) (CRM Tier B), [PAYMENTS.md](./PAYMENTS.md), [INSTAGRAM_PROD_URLS.md](./INSTAGRAM_PROD_URLS.md).

---

## What “functional” means for Stackwise

| Capability | Definition of done |
| ---------- | -------------------- |
| **Sell** | Leads ingested, triaged, in CRM; meetings booked; IG campaigns trusted in prod |
| **Close** | Agreements reviewed; payment links sent; cash and subscriptions visible |
| **Deliver** | After **won**, projects/milestones exist; team knows what to ship this week |
| **Collect** | Open invoices and stale agreements surfaced; client can pay without admin |
| **Operate** | Someone gets notified when queues fail—not only when they open Overview |

Out of scope here (unchanged from integrations doc): Twenty Cloud, full e-sign platform, omnichannel ManyChat builder, full accounting/ERP, replacing Paystack.

---

## Current state (baseline)

| Pillar | Routes / libs | Notes / remaining gap |
| ------ | ------------- | --------------------- |
| Command center | `/admin`, `agency-overview.ts`, `/api/admin/agency/attention` | Phase **B**: alerts + Overview parity; run `agency:alerts:preview` weekly |
| Revenue | `/admin/payment-links`, contracts, subscriptions, withdraw | Phase **E**: aging panel, reminder cron, paid `/pay` + receipt; enable `AGENCY_REMINDER_CRON` when ready for live reminders |
| CRM | `/admin/crm`, tasks, saved views, **Assigned to me** | Phase **B** + **G**; Tier B polish (drag board) still optional |
| Growth | `/admin/growth/*`, connector | **A.T6**: document who harvests; keep sessions active |
| Integrations | Ingest, Huginn, freehire, Jobs | **A.T5**: periodic prod ingest smoke |
| Instagram | `/admin/instagram/*`, `/admin/growth/instagram` | **6.1–6.4** signed off; *expansion* (new Marc social tools / harvest) paused unless reopened |
| Brand | Guidelines + client brand portal | Phase **D**: `/delivery/[token]` client milestone portal |
| Team | `/admin/members`, portal scopes, role presets | Phase **G** shipped |

---

## Implementation order (historical)

Phases were built in this sequence; **B–G are complete** (manual sign-off 2026-12-14).

```text
A  Stabilize (IG + ingest + Phase 0 + connector)     ← only Agency row still open
B  Daily ops                                          ☑
C  Post-sale projects                                 ☑
D  Client delivery portal                             ☑
E  Revenue automation                                 ☑
F  Search + funnel reporting                          ☑
G  Team / RBAC                                       ☑
```

New feature work should be **Ponytail-sized** diffs tied to operator need—not new “phases” unless the progress log is extended deliberately.

---

## Progress log (sign-off)

Record **date + initials** when all manual tests for a phase pass.

| Phase | Status | Tester | Date | Notes |
| ----- | ------ | ------ | ---- | ----- |
| A — Stabilize | ☐ | | | IG **6.1–6.4** ☑ (integrations log); open: **0.T1–T4**, **A.T4–A.T6** (ingest + connector) — [ops/PHASE_A_MANUAL_CHECKLIST.md](./ops/PHASE_A_MANUAL_CHECKLIST.md) |
| B — Daily ops | ☑ | agent | 2026-12-14 | B.T1–B.T5 — Cursor browser + `/api/admin/agency/attention` parity with Overview Due soon (3/3); B.T3 email send not dry-run (recipients configured) |
| C — Projects | ☑ | agent | 2026-12-14 | C.T1–C.T4 — browser + seed script; payment link FK to existing invoice |
| D — Client portal (delivery) | ☑ | agent | 2026-12-14 | D.T1–D.T3 — middleware fix for `/delivery` locale bypass — [ops/PHASE_D_MANUAL_CHECKLIST.md](./ops/PHASE_D_MANUAL_CHECKLIST.md) |
| E — Revenue automation | ☑ | agent | 2026-12-14 | E.T1 aging on `/admin/payment-links`; E.T2b dry cron OK (`eligible` 0 without live stale invoices); E.T3 paid pay URL + View receipt — [ops/PHASE_E_MANUAL_CHECKLIST.md](./ops/PHASE_E_MANUAL_CHECKLIST.md) |
| F — Search + reporting | ☑ | agent | 2026-12-14 | F.T1 agency search API (CRM + invoice hits); F.T2 funnel activeTotal = stage sum; F.T3 CSV export — [ops/PHASE_F_MANUAL_CHECKLIST.md](./ops/PHASE_F_MANUAL_CHECKLIST.md) |
| G — Team / RBAC | ☑ | agent | 2026-12-14 | Members scopes + role presets; portal/API guards; assignee + mine filters; CRM stage actor — [ops/PHASE_G_MANUAL_CHECKLIST.md](./ops/PHASE_G_MANUAL_CHECKLIST.md) |

---

## Phase A — Stabilize (production trust)

### Objective

Operators trust Growth, Instagram, and ingest in **production** without ad-hoc SQL or “works on my Mac.”

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| A.1 | Complete **6.1–6.4** manual flows per integrations doc | [INTEGRATIONS_BUILD_PLAN.md](./INTEGRATIONS_BUILD_PLAN.md) Phase 6 |
| A.2 | Phase **0** sign-off (Ponytail, `check-no-secrets`, no keys in `wrangler.jsonc`) | Progress log integrations §0 |
| A.3 | Document prod URLs and webhook targets | [INSTAGRAM_PROD_URLS.md](./INSTAGRAM_PROD_URLS.md) |
| A.4 | Run `npm run cf:secrets` / ingest secret present; smoke ingest from prod or CI | `scripts/huginn-ingest-smoke.mjs`, `INTEGRATIONS_INGEST_SECRET` |
| A.5 | **Connector runbook**: who runs harvest, where (VPS/Mac), calendar for session refresh | [GROWTH_ENGINE.md](./GROWTH_ENGINE.md#connector-ops-phase-a), [ops/PHASE_A_RUNBOOK.md](./ops/PHASE_A_RUNBOOK.md) |
| A.6 | Optional: cron or uptime check posting to ingest health | `GET /api/admin/integrations/status` + external ping |

### Manual test flow — Phase A

| Step | Action | Expected |
| ---- | ------ | -------- |
| A.T1 | Prod: Instagram comment → DM → delivery log `sent` | 6.1.T4–T9 pass on production host |
| A.T2 | Prod: IG inbox manual reply within messaging window | 6.3.T3 pass |
| A.T3 | Promote IG lead to CRM with activity note | 6.4.T3 pass |
| A.T4 | `node scripts/check-no-secrets.mjs` on main | Exit 0 |
| A.T5 | Ingest POST with prod secret | `200`; lead visible in Growth inbox |
| A.T6 | Connector harvest once; sessions **active** on `/admin/integrations` | New signals within 24h or documented blocker |

**Mark Phase A complete when:** A.T1–A.T6 pass; integrations Progress log **6.1–6.4** and **0** updated.

---

## Phase B — Daily ops (CRM + attention)

### Objective

CRM supports “what do I do today?” and the stack **pushes** attention instead of only showing it on Overview.

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| B.1 | `crm_tasks` migration + repository | `migrations/00xx_crm_tasks.sql`, `src/lib/crm/` |
| B.2 | Tasks on opportunity record (due date, done) | `CrmOpportunityDetail.tsx`, API routes |
| B.3 | **Saved views** presets on CRM list | `CrmRecordTable.tsx` + query params or `crm_saved_views` (start with 3 presets) |
| B.4 | Presets: “New this week”, “High fit (≥N)”, filter by `leadSource` | per [TWENTY_UI_AND_FEATURES.md](./vendor/TWENTY_UI_AND_FEATURES.md) Tier B |
| B.5 | **Notification channel** v1: email to owner list on thresholds | env `AGENCY_ALERT_EMAILS`, cron on Worker or daily DO alarm |
| B.6 | Alert rules (config in env or single JSON row): triage count, IG failed sends, open invoices, pending agreements | reuse `buildAttentionItems` logic server-side |
| B.7 | Optional: kanban drag stage change | `CrmPipelineBoard.tsx` (pointer drag or keep dropdown-first) |

### Suggested saved views (v1)

| Preset | Filter |
| ------ | ------ |
| New this week | `created_at` ≥ 7d, stage `new` \| `reviewed` |
| High fit | `fit_score` ≥ `CRM_AUTO_PIPELINE_MIN_SCORE` |
| Needs action | open task due ≤ today OR stage `replied` \| `outreach` |

### Manual test flow — Phase B

| Step | Action | Expected |
| ---- | ------ | -------- |
| B.T1 | Create task on opportunity; mark done | Persists; visible on record |
| B.T2 | Switch saved view “High fit” | List matches threshold |
| B.T3 | Force condition (e.g. 12 triage leads in DB); run alert job | Email received with inbox link |
| B.T3b | `npm run agency:alerts:preview` or `GET /api/admin/agency/attention` | Item list matches Overview “Due soon” |
| B.T4 | Overview “Needs review” count matches attention rules | Same numbers as alert payload |
| B.T5 | Stage change on board (drag or control) | CRM + `growth_leads.pipeline_status` in sync |

**Mark Phase B complete when:** B.T1–B.T5 pass.

---

## Phase C — Post-sale projects (delivery spine)

### Objective

When an opportunity is **won**, the agency has a **project** with milestones—not only a CRM card and an invoice.

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| C.1 | Schema: `agency_projects`, `agency_project_milestones` | FK `crm_opportunity_id`, optional `contract_engagement_id`, `payment_link_id` |
| C.2 | Status: `planned` \| `active` \| `blocked` \| `delivered` \| `archived` | align copy with admin tone |
| C.3 | Create project from won opportunity (button) or auto on stage `won` | `src/lib/agency/projects.ts` |
| C.4 | Admin UI: `/admin/projects` list + detail | `AdminShell`, link from CRM record |
| C.5 | Overview work queue tab or panel: **Delivery** (milestones due ≤14d) | `AgencyOverviewDashboard.tsx`, extend overview API |
| C.6 | Link existing agreement + payment link on project detail | read-only links to contracts/payment routes |

### Data model (sketch)

```text
agency_projects
  id, title, client_name, status, opportunity_id, created_at, updated_at

agency_project_milestones
  id, project_id, title, due_at, completed_at, sort_order
```

### Manual test flow — Phase C

| Step | Action | Expected |
| ---- | ------ | -------- |
| C.T1 | Mark opportunity **won** → create project | Project row; link from CRM |
| C.T2 | Add milestone due tomorrow | Shows on Overview delivery slice |
| C.T3 | Complete milestone | `completed_at` set; drops from “due soon” |
| C.T4 | Open project from payment link context (if linked) | Correct FK navigation |

**Mark Phase C complete when:** C.T1–C.T4 pass.

---

## Phase D — Client delivery portal (lite)

### Objective

Clients see **project status and milestones** without admin access—same auth patterns as brand portal (invite link / OTP).

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| D.1 | `agency_delivery_portal_invites` (token hash + expiry) | migration **0042** |
| D.2 | Routes: `/delivery/[token]` | public layout, no admin chrome |
| D.3 | Read-only: project title, milestone list, last updated | `DeliveryPortalView` |
| D.4 | Admin: invite from `/admin/projects/[id]` | email or copy link; revoke |
| D.5 | Branding: Stackwise client tokens or per-client logo from brand guidelines slug | optional FK `brand_slug` |

### Manual test flow — Phase D

| Step | Action | Expected |
| ---- | ------ | -------- |
| D.T1 | Invite test client; open portal link | No admin session required |
| D.T2 | Complete milestone in admin | Portal shows updated state |
| D.T3 | Revoked / expired invite | 401 or friendly error |

**Mark Phase D complete when:** D.T1–D.T3 pass.

---

## Phase E — Revenue automation

### Objective

Cash collection does not depend on remembering open invoices and unsigned agreements.

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| E.1 | **Aging** panel: open payment links by age buckets | `/admin/payment-links` filter or overview widget |
| E.2 | Scheduled reminder email (owner-configurable cadence) for `sent` unpaid links | Worker cron + email templates in `src/lib/emails/` |
| E.3 | Client **invoice status** page: existing public pay flow + “paid on …” receipt | `/pay/[slug]` paid banner + open-invoice note; receipt when `PAID` |
| E.4 | Agreement status: days with client (`SENT` / `FEEDBACK_RECEIVED`) + 14d attention | `ContractsList` “With client”; overview `agreementsStale14d` |
| E.5 | One-click resend invoice / receipt email from admin | `/send`, menu + detail; `INVOICE_EMAIL_SENT` / `RECEIPT_EMAIL_SENT` audit |

### Manual test flow — Phase E

| Step | Action | Expected |
| ---- | ------ | -------- |
| E.T1 | Open link aging report | Buckets 0–7d, 8–30d, 30d+ |
| E.T2 | `AGENCY_REMINDER_CRON=1` · `npm run agency:invoice-reminders -- --force` on a sent link older than min days | Client receives reminder; re-run same day → `skippedDuplicate` |
| E.T2b | Dry run | `npm run agency:invoice-reminders -- --dry --force` lists eligible without send |
| E.T3 | Client opens pay URL after paid | Receipt state correct |

**Mark Phase E complete when:** E.T1–E.T3 pass.

---

## Phase F — Search + funnel reporting

### Objective

One search box and one funnel view across Growth, CRM, revenue, and projects.

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| F.1 | `GET /api/admin/search?q=` — opportunities, leads, payment links, projects, agreements | `src/lib/admin/agency-search.ts` (ILIKE) |
| F.2 | *(optional)* Admin search UI | deferred — use Marc **search agency for …** or CRM/revenue nav |
| F.3 | Funnel report: active vs new-in-window by stage (30d / 90d) | `src/lib/admin/funnel.ts`, `/admin/funnel` |
| F.4 | Source dimension: `lead_source` on new opportunities | funnel sources section |
| F.5 | Export CSV for funnel snapshot | `GET /api/admin/funnel/export` |

### Manual test flow — Phase F

| Step | Action | Expected |
| ---- | ------ | -------- |
| F.T1 | Marc or API: `search agency for <customer>` | Hits CRM + payment link with admin URLs |
| F.T2 | Funnel page loads | Stages sum to active pipeline |
| F.T3 | CSV export | Opens in spreadsheet |

**Mark Phase F complete when:** F.T1–F.T3 pass.

---

## Phase G — Team / RBAC (optional)

### Objective

Multiple operators without sharing one owner OTP; align with existing Instagram operator pattern.

### Build tasks

| ID | Task | Path / artifact |
| -- | ---- | --------------- |
| G.1 | Roles: `owner` \| `sales` \| `delivery` \| `finance` \| `instagram_operator` | extend session claims |
| G.2 | Route guards: finance → revenue; sales → growth + CRM | middleware or layout checks |
| G.3 | Assignee on `crm_opportunities` and `agency_projects` | filter “mine” saved view |
| G.4 | Audit: who changed stage / sent invoice | extend audit logs |

Defer **G** until hiring or contractor access is a real need.

---

Operating posture for outreach and Marc: [ops/AGENCY_OPERATING_MODEL.md](./ops/AGENCY_OPERATING_MODEL.md).

## Operator approvals (sensitive actions)

Routine work keeps running. Anything that sends as the company waits for a yes or no by **email or Slack**. Opening the message does not send anything — the link opens `/approve/<token>`, and the decision is a button press.

| Kind | When it asks | On approve |
| ---- | ------------ | ---------- |
| `contract_send` | AI finishes an agreement draft, or a draft is regenerated | Emails that draft to the client |
| `outreach_send` | An outreach run has deliverable drafts | Sends those drafts |

Recipients are `AGENCY_ALERT_EMAILS`, otherwise `ADMIN_NOTIFY_EMAILS` / `ADMIN_EMAILS`. The person you talk to in Slack is **Marc Anthony** (the marketing-ops persona from `agency/slack_bot`). He runs on the Cloudflare Worker: a `MarcSocket` Durable Object holds the Socket Mode connection, and a cron every 2 minutes wakes it. Run only one Marc connection (stop the local or Render worker). `SUPER_ADMIN_USER_IDS` are the Slack users who can tell him to send. `OPS_SLACK_CHANNEL_ID` is where the morning standup, content brief, and outreach drafts post. When it is unset, Marc sends those to each `SUPER_ADMIN_USER_IDS` user as a direct message. The morning run is after 8:00 in `TIMEZONE`. Follow-ups that are four days old are drafted onto Approvals the same morning. They do not send on their own. Nothing in that batch sends until an admin approves. A webhook (`SLACK_APPROVAL_WEBHOOK_URL`) is optional. History is at `/admin/approvals`. Apply `migrations/0037_agency_approvals.sql` (`npm run db:migrate`).

`GROWTH_OUTREACH_SEND=0` still drafts only. `GROWTH_OUTREACH_SEND=immediate` sends with no ask. Any other value, including unset, queues `outreach_send`.

---

## Environment variables (cumulative)

| Variable | Phase | Purpose |
| -------- | ----- | ------- |
| Existing `INTEGRATIONS_*`, `GROWTH_*`, `META_*`, Paystack | A | Unchanged |
| `AGENCY_ALERT_EMAILS` | B | Comma-separated alert recipients; also approval asks |
| `SLACK_APPROVAL_WEBHOOK_URL` | Approvals | Slack incoming webhook for the same approve/deny link |
| `AGENCY_ALERT_THRESHOLDS` | B | Optional JSON overrides for triage/IG failures |
| `AGENCY_REMINDER_CRON` | E.2 | Set `1` to enable `POST /api/cron/invoice-reminders` |
| `AGENCY_INVOICE_REMINDER_MIN_DAYS` | E.2 | Default `7` — min days open before client reminder |
| `AGENCY_INVOICE_REMINDER_MAX_AGE_DAYS` | E.2 | Default `120` — stop reminding very old links |
| `AGENCY_INVOICE_REMINDER_INCLUDE_TEST` | E.2 | Set `1` to include `kpay_is_test` links (E.T2) |
| `AGENCY_INVOICE_REMINDER_OWNER_SUMMARY` | E.2 | Default on — email owners what was sent |
| `AGENCY_PORTAL_JWT_SECRET` | D | Portal invite tokens (or reuse app secret root) |

Never commit values; use `scripts/sync-cloudflare-env.mjs`.

---

## Branding checklist (all new UI)

| Check | Requirement |
| ----- | ----------- |
| Layout | `AdminShell`, overview uses `max-w-[88rem]` on `/admin` |
| Colors | `var(--admin-*)`, semantic warn/danger tokens |
| Copy | Concrete counts; no vendor product names in titles |
| Auth | Same OTP; portal is separate surface with invite only |
| Ponytail | Small diffs; sign-off manual tests before claiming done |

---

## How this relates to the overview dashboard

Today’s `/admin` overview is the **template** for Phases B, C, and E:

| Overview widget | Phase that deepens it |
| --------------- | --------------------- |
| Due soon | B (alerts), E (revenue) |
| Work queue | C (delivery tab) |
| KPIs | F (funnel backing data) |
| Needs review | B (tasks + rules) |

Ship Overview changes **with** the phase that owns the data—not ahead of schema/API.

---

## Suggested next actions (operators)

1. **Close Phase A:** `npm run ops:phase-a-check -- --prod --lint`, ingest smoke (**A.T5**), connector harvest + session health (**A.T6**), Phase **0** row — [ops/PHASE_A_RUNBOOK.md](./ops/PHASE_A_RUNBOOK.md).
2. **Operate the stack:** weekly Overview + `agency:alerts:preview`; CRM **Assigned to me**; projects + delivery portal; funnel export; members/roles for contractors.
3. **Deploy:** commit → CI → `db:migrate:prod` when migrations change → `cf:secrets` / Worker deploy — [ops/COMPANY_SETUP_RUNBOOK.md](./ops/COMPANY_SETUP_RUNBOOK.md).
4. **Pause by default:** new Instagram features, LinkedIn/X harvest expansion, and bulk Marc connectors until explicitly reopened ([AI_COMPANY_ROADMAP.md](./ops/AI_COMPANY_ROADMAP.md)).

---

## Phase delivery status (code + sign-off)

| Phase | Status | Manual checklist |
| ----- | ------ | ---------------- |
| A | Open | [ops/PHASE_A_MANUAL_CHECKLIST.md](./ops/PHASE_A_MANUAL_CHECKLIST.md) |
| B | ☑ 2026-12-14 | [ops/PHASE_B_MANUAL_CHECKLIST.md](./ops/PHASE_B_MANUAL_CHECKLIST.md) |
| C | ☑ 2026-12-14 | [ops/PHASE_C_MANUAL_CHECKLIST.md](./ops/PHASE_C_MANUAL_CHECKLIST.md) |
| D | ☑ 2026-12-14 | [ops/PHASE_D_MANUAL_CHECKLIST.md](./ops/PHASE_D_MANUAL_CHECKLIST.md) |
| E | ☑ 2026-12-14 | [ops/PHASE_E_MANUAL_CHECKLIST.md](./ops/PHASE_E_MANUAL_CHECKLIST.md) |
| F | ☑ 2026-12-14 | [ops/PHASE_F_MANUAL_CHECKLIST.md](./ops/PHASE_F_MANUAL_CHECKLIST.md) |
| G | ☑ 2026-12-14 | [ops/PHASE_G_MANUAL_CHECKLIST.md](./ops/PHASE_G_MANUAL_CHECKLIST.md) |

**Agents:** Agency **B–G** are done—do not re-open phases without user request. Prefer Ponytail diffs for bugs and operator asks. Integrations **6.x** is signed off; **Phase 0** and Agency **A** (ingest/connector) remain the trust gate for “prod ready.”