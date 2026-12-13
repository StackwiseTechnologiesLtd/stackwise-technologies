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

**Production trust — Agency Phase A** ([PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md))

**No second IG account for now:** complete **6.1.T1–T3, T5–T9**, ingest, and connector first; defer **6.1.T4** until another IG user can comment on the guide post.

1. **Instagram 6.1.T4** (when a test IG user exists) — comment → DM → delivery `sent`.
2. **6.2 → 6.3** (triggers, inbox reply in window).
3. **6.4** when ready (promote IG lead to CRM).
4. **A.T5** ingest smoke with prod secret.
5. **A.T6** connector harvest + LinkedIn/X **active** on `/admin/integrations`.
6. Update progress tables in integrations doc §0 and §6.x and agency doc Phase A.

Nothing new should expand Marc **asks** on Instagram until **6.3** is signed off.

**Parallel (operators):** Marc chats + Slack dedupe — migrate **0039**, sync Worker `DATABASE_URL`, optional `MARC_SLACK_TEAM_ID`.

---

## Code mostly shipped — sign off next

| Track | What exists | Sign-off |
| ----- | ----------- | -------- |
| **Integrations 1–5** | Ingest, CRM, Huginn, freehire, Jobs | Already ☑ in integrations log |
| **Agency B** | `crm_tasks`, saved views, `POST /api/cron/agency-alerts`, Marc DO digest | B.T1–B.T5 |
| **Agency F** | `/admin/search`, `/admin/funnel`, Marc funnel + agency search | F.T1–F.T3 |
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

Per [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md):

| # | Capability | Gate progression |
| - | ---------- | ---------------- |
| 1 | Instagram 6.x | `reads` → **asks** for reply (after 6.3) |
| 2 | LinkedIn / X | `reads` (sessions on integrations hub) |
| 3 | Alert thresholds | `reads` via brief + email (B.5–B.6) |
| 4 | Calendar / content | optional `reads` for publish queue |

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