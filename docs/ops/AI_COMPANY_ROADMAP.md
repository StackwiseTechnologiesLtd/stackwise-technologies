# AI company roadmap (Stackwise operator stack)

Single view of **what Marc + admin are for** and **what to focus on now**. Deep detail stays in the linked build plans.

**Posture:** [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md)  
**Marc setup:** [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md)  
**Operator checklist:** [COMPANY_SETUP_RUNBOOK.md](./COMPANY_SETUP_RUNBOOK.md)  
**Integrations:** [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md)  
**Agency software:** [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md)

**Last aligned:** 2026-12-14

---

## The five capabilities (current)

| Capability | In production today | Signed off |
| ---------- | -------------------- | ---------- |
| **Sell** | Growth ingest, CRM (tasks, views), IG **6.1–6.4**, funnel + agency search | Integrations 6.x; Agency **F** |
| **Close** | Approvals, agreements, payment links, aging, reminder cron (opt-in) | Agency **E** |
| **Deliver** | Won → projects/milestones, client `/delivery` portal | Agency **C**, **D** |
| **Collect** | Pay URLs, receipts, invoice email audit | Agency **E** |
| **Operate** | Overview attention, agency alert cron, Marc Slack + `/admin` | Agency **B**; **G** for members/roles |

---

## Critical path (now)

1. **Close Agency Phase A** (non-IG): Phase **0** row, **A.T4–A.T6** (secrets CI, prod ingest, connector cadence) — [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md).
2. **Ship + migrate prod** after code changes: `npm run db:migrate:prod` (currently **46** SQL files), `cf:secrets`, Worker deploy — [COMPANY_SETUP_RUNBOOK.md](./COMPANY_SETUP_RUNBOOK.md).
3. **Run the business on B–G** — do not start new “phases” unless there is a named operator need.

### Paused unless you reopen explicitly

- **New** Instagram / LinkedIn / X Marc tools and connector harvest expansion (existing IG automation in prod stays; **6.x sign-off is done**).
- Bulk third-party imports from CMND — [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md).

### Optional re-verify

- **6.1.T4** live comment from a second IG user if you want a fresh prod proof (signed off 2026-12-14 with operator + smoke).

---

## Build plan progress (summary)

| Track | Status |
| ----- | ------ |
| Integrations **0** | ☐ — automated **0.T2–T4**; **0.T1** ongoing Ponytail judgement |
| Integrations **1–5** | ☑ |
| Integrations **6.1–6.4** | ☑ 2026-12-14 |
| Agency **A** | ☐ (IG done; ingest + connector + Phase 0) |
| Agency **B–G** | ☑ 2026-12-14 |

---

## Next Marc integrations (one at a time)

Per [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md). Default queue after trust gate:

| Priority | Capability | Notes |
| -------- | ---------- | ----- |
| 1 | Alert thresholds / brief | Shipped with B — tune `AGENCY_ALERT_*` |
| 2 | Projects / delivery | Shipped — `project_status`, milestones |
| 3 | Revenue reads | `revenue status`, funnel, agency search |
| — | *Paused* | LinkedIn/X harvest expansion, new IG **asks** |
| — | Optional | Calendar/content reads, Cal.com, next third-party with business case |

---

## Weekly operator rhythm

| When | Action |
| ---- | ------ |
| Daily | `/admin` — pulse + attention; clear Approvals |
| Morning | Marc standup/brief in Slack (deduped) |
| Weekly | Overview triage; **Assigned to me** in CRM/projects; open invoices aging |
| Verify alerts | `npm run agency:alerts:preview` vs Overview “Due soon” |
| DB | After schema changes: `npm run db:migrate` / `db:migrate:prod` |
| Connector | If harvesting: `growth:connect` + harvest per [GROWTH_ENGINE.md](../GROWTH_ENGINE.md) |

---

## Agents working this repo

1. Agency **B–G** and IG **6.x** are signed off—treat docs as current; only extend phases when the user asks.
2. Update progress tables when the user confirms a manual test passed (do not self-sign-off new phases).
3. Marc: same behavior on web + Slack; gates in `marc-tools.ts`.
4. No secrets in git; `npm run check:no-secrets` before config PRs.