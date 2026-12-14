# Integrations and Marc tools — one at a time

How Stackwise adds **third-party** capabilities so Marc can **read** or **act** (with the right gate), without importing a second product stack.

**Related:** [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md) (ship order), [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md) (intents + Approvals), [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md) (gates). **Public positioning:** [stackwisetechnologies.com/en](https://stackwisetechnologies.com/en).

---

## What Stackwise is (operator context)

Stackwise Technologies is a **creative + software development agency** in the digital space: custom builds, SaaS and portals, mobile, cloud/DevOps, **AI assistants and automation**, social and marketing surfaces, integrations (payments, CRM, APIs), and **ongoing maintenance** after launch.

Marc is the in-house operator for **our agency**, not a generic chatbot:

- **Sell** — leads, outreach, CRM, social (Instagram, LinkedIn, X), ingest from Huginn/freehire.
- **Close** — agreements, payment links, subscriptions (human yes on client-visible sends).
- **Deliver** — CRM stages, `agency_projects`, milestones, client portals (per [AGENCY_OPS_BUILD_PLAN.md](../AGENCY_OPS_BUILD_PLAN.md)).
- **Run** — integrations health, alerts, content calendar, internal admin.

Landing copy (“discovery → iterative delivery”, “agents that finish the job”, “integrations: payments, CRM, third-party APIs”) is the **north star** for which tools Marc should eventually touch—not every connector on day one.

---

## Reference repos (ideas only)

Use these **locally** for patterns when scoping the **next** integration. Do **not** copy the CMND monolith, Activepieces tree, or UI wholesale into this repo.

| Repo | Path (local) | Borrow |
| ---- | ------------ | ------ |
| **cmnd-ai-api** | `~/Documents/GitHub/cypruscodes/cmnd-ai-api` | Tool shape: name, description, category, `dangerous`, argument schema, `runCmd` — see `src/services/tools/built-in/`. Activepieces community pieces: `src/services/tools/activepieces/community/` — Stackwise mirror: `src/lib/ops/marc-pieces/community/` ([MARC_PIECES.md](./MARC_PIECES.md)). |
| **cmnd-ai-ui** | `~/Documents/GitHub/cypruscodes/cmnd-ai-ui` | Connection setup UX: `IntegrationComponents/`, integrations product flow, connection tables — **inspire** Stackwise `AdminHome` chips + `/admin` integration pages, not Ant Design parity. |

**Stackwise mapping (CMND → Marc):**

| CMND concept | Stackwise |
| ------------ | --------- |
| `CMNDTool` + `builtInToolSet` | `MarcToolDefinition` in `MARC_TOOL_REGISTRY` + `classifyMarcIntent` + `handleMarcTurn` |
| `dangerous: true` / human handover | Gate **`asks`** → `/admin/approvals` |
| Connection / OAuth per org | `/admin/integrations` hub + Neon (`growth_platform_credentials`, ingest) + `getIntegrationsStatus()` |
| Activepieces community actions | **Out of scope** unless one action is the whole integration; prefer ingest fabric + thin Worker/cron |

---

## Rule: one integration at a time

Add capacity only when there is a **concrete agency need** (revenue, delivery, or ops pain), not because CMND lists a connector.

1. **Name the job** — e.g. “reply to IG leads in window”, “pull job posts from X”, “sync invoice paid event”.
2. **Check build plan phase** — finish prerequisites in [INTEGRATIONS_BUILD_PLAN.md](../INTEGRATIONS_BUILD_PLAN.md) / Phase A before expanding **asks** on a new channel.
3. **Implement the smallest path** — ingest or read API → Neon → admin UI if needed → **one** Marc read intent, then **one** act intent if warranted.
4. **Register the tool group** — `MARC_INTEGRATION_GROUPS` in `marc-tool-registry.ts` (operator-facing summary).
5. **Register the action** — `marc-tool-registry.ts` (`MarcToolDefinition`); see [MARC_TOOL_REGISTRY.md](./MARC_TOOL_REGISTRY.md).
6. **Wire Marc** — `slack-intent.ts`, `slack-ops.ts`, `marc-trace.ts`; same behavior on **Slack** and **`POST /api/admin/marc`**.
7. **Manual test + sign-off** — phase table in integrations or agency ops doc; do not flip gate to `does`/`asks` without passing the flow.
8. **Then** pick the next integration.

Do not batch-import Discord/Notion/Shopify/etc. from CMND Activepieces folders.

---

## Marc gates (reminder)

| Gate | Meaning | Examples today |
| ---- | ------- | -------------- |
| **reads** | Status, counts, summaries | Integrations report, Huginn ingest log, Instagram health, agreements in journey brief |
| **does** | Internal state change, no client send | CRM stage move, promote to CRM, project/milestone updates, web discover |
| **asks** | Client-visible or risky | Outreach send, follow-ups, agreement send |

If a CMND tool is `dangerous` or sends external email/DM, default to **`asks`** in Stackwise.

---

## Suggested integration queue (after current Phase A / 6.x)

Order by **agency** need, not alphabetically. Revisit when a phase ships.

| Priority | Integration / capability | Marc start | Manual test IDs (sign-off) |
| -------- | ------------------------ | ---------- | -------------------------- |
| 1 | **Instagram 6.1–6.4** (in-repo) | `instagram_status`, `instagram_inbox` (**reads**); DM reply stays admin UI until **6.3** | **6.1.T1–T9** (T4 needs 2nd IG user); **6.2.T1–T6**; **6.3.T3** inbox reply; **6.4.T3** Promote to CRM on `/admin/instagram/inbox` → `/admin/crm/opportunities/:id` — [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md) |
| 2 | **LinkedIn** (harvest + inbox cache) | reads → asks | Harvest via Growth Connect. **DMs/notifications:** sync on dev (`npm run growth:linkedin-inbox` or Marc *sync linkedin inbox*); Marc reads Neon on Worker. Draft reply → revise in chat → *queue linkedin reply* → Approvals; operator pastes send (no auto-DM yet). |
| 3 | **Huginn / freehire** | reads (done); optional act | Ingest only unless a defined auto-action is approved |
| 4 | **Paystack / payment links** | reads (**shipped**) | Marc: `revenue status` / `open invoices` · brief + Overview parity; no charge without human |
| 5 | **Contracts** | reads + asks on send | Agreement queue tied to journey |
| 6 | **Calendar / content** | reads | Digest + due posts |
| 7 | **Next third-party** | TBD | Pick from CMND **only** when a row above is done and a deal requires it |

When you open a new integration, add a row to this table with owner, gate target, and manual test ID.

---

## Checklist — new integration → Marc tool

```text
[ ] Business case one paragraph (which landing capability it supports)
[ ] Data lands in Neon (or Worker state) with audit trail
[ ] Admin connection UI or env documented; secrets via cf:secrets
[ ] getIntegrationsStatus() or dedicated health if operator-facing
[ ] MARC_TOOLS entry with correct gate
[ ] Intent(s) + handleMarcTurn + trace labels
[ ] Vitest for intent/parser; Playwright API smoke if HTTP
[ ] Manual test step in INTEGRATIONS_BUILD_PLAN or AGENCY_OPS progress log
[ ] Approvals type if gate is asks
```

---

## Conversations (Slack + admin)

Operators use the same phrases in **Slack DM** and **Admin home** Marc drawer. Worker path: `marc-socket.ts` → `handleMarcTurn`. No separate Slack-only feature flags unless documented.

For third-party **conversation** channels (WhatsApp, IG DM, email threads), model **inbox in admin** first; Marc **reads** thread status; **asks** before sending—mirror CMND “handover to human” rather than full autopilot.