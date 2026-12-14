# AI company roadmap (Stackwise operator stack)

Single view of **what Marc + admin are for** and **what to do next**. Deep detail stays in the linked build plans.

**Posture:** [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md)  
**Marc setup:** [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md)  
**Operator checklist:** [COMPANY_SETUP_RUNBOOK.md](./COMPANY_SETUP_RUNBOOK.md)  
**Integrations order:** [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md)  
**Agency software order:** [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md)

---

## The five capabilities

| Capability | Marc / admin today | Done when |
| ---------- | ------------------ | --------- |
| **Sell** | Growth harvest, CRM, outreach drafts, IG (in progress) | Phase A + IG 6.1–6.4 signed off in prod |
| **Close** | Approvals, agreements, payment links | Phase E (reminders, aging) |
| **Deliver** | Won → projects/milestones, Marc can complete milestones | Phase C signed off; Phase D client portal |
| **Collect** | Revenue on Overview; Marc `revenue status` | Phase E self-serve invoice status |
| **Operate** | Home pulse + attention chips, Slack standup/brief, agency alert email, deduped Marc DMs | Phase B alerts verified; connector runbook followed |

---

## Critical path (do this first)

**Operator choice (Dec 2025):** **Social channels paused** — no new Instagram / LinkedIn / X Marc tools, no Phase 6 manual sign-off push, no connector harvest work until deliberately resumed. Existing IG automation in prod stays as-is; do not expand scope.

**Active path — agency software (non-social)**

1. **Agency B** — CRM tasks, saved views, agency alert email vs Overview parity ([AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md) B.T1–B.T5).
2. **Agency C** — Projects/milestones in weekly rhythm (C.T1–C.T4; prod migrate).
3. **Agency E** — Revenue aging + reminders (mostly code-shipped; sign-off + client status when ready).
4. **Stabilize (non-social)** — Phase **0.T4** secrets discipline; **A.T5** ingest smoke if using Huginn/freehire; Marc admin + Slack parity.

**Deferred (social / harvest)**

- Instagram **6.1–6.4** manual tests ([PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md) § Instagram).
- **A.T6** LinkedIn/X connector harvest.
- Marc **instagram_*** / **linkedin_*** expansion beyond current read tools.

**Parallel (operators):** Marc chats + Slack dedupe — migrate **0039**, sync Worker `DATABASE_URL`, optional `MARC_SLACK_TEAM_ID`.

---

## Code mostly shipped — sign off next

| Track | What exists | Sign-off |
| ----- | ----------- | -------- |
| **Integrations 1–5** | Ingest, CRM, Huginn, freehire, Jobs | Already ☑ in integrations log |
| **Agency B** | `crm_tasks`, saved views, `POST /api/cron/agency-alerts`, Marc DO digest | B.T1–B.T5 |
| **Agency F** | `/admin/funnel`, Marc funnel + agency search API | F.T1–F.T3 |
| **Agency C** | `/admin/projects`, auto-project on won, Marc journey/milestones | C.T1–C.T4 + migrate prod |
| **Marc** | Tools registry, admin + Slack parity, conversations + delivery log | M.11–M.12 in Marc setup doc |

---

## After Phase A (recommended order)

```text
1. Finish Phase B sign-off (daily CRM + alert email matches Overview).
2. Finish Phase C sign-off (delivery spine in weekly rhythm).
3. Phase D — client delivery portal (lite).
4. Phase E — revenue automation (invoice aging, reminders).
5. Phase F — search + funnel reporting.
6. Phase G — team RBAC (when hiring).
```

---

## Next Marc integrations (one at a time)

Per [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md). **Social rows paused** until the team reopens harvest/IG.

| # | Capability | Gate progression |
| - | ---------- | ---------------- |
| 1 | Alert thresholds | `reads` via brief + email (B.5–B.6) |
| 2 | Projects / delivery | `reads` + milestone tools (Phase C) |
| 3 | Revenue | `reads` (`revenue status`); no new payment connectors |
| — | *Paused:* Instagram 6.x | `reads` only — no new **asks** |
| — | *Paused:* LinkedIn / X | sessions + harvest |
| — | *Optional:* Calendar / content | publish queue `reads` |

Do not import CMND/Activepieces connectors in bulk.

---

## Weekly operator rhythm

| When | Action |
| ---- | ------ |
| Daily | Open `/admin` — pulse + attention chips; clear Approvals |
| Morning | Marc standup/brief in Slack (deduped) |
| Weekly | Overview → triage, projects due, open invoices |
| Verify alerts | `npm run agency:alerts:preview` — same items as Overview “Due soon” + email |
| As needed | `/admin/conversations` — continue in admin or Slack |
| Connector | Refresh Growth sessions; harvest per [GROWTH_ENGINE.md](../GROWTH_ENGINE.md) |

---

## Agents working this repo

1. Respect phase order in workspace rules.
2. Prefer **manual test row** updates only when the user confirms a phase passed.
3. Marc changes: same behavior on web + Slack; gates in `marc-tools.ts`.
4. No secrets in git; `npm run check:no-secrets` before config PRs.