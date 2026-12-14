# Marc tool contracts (CMND-style)

Marc does not call integrations with guessed shapes. Each **intent that reads or mutates agency data** is a row in `MARC_TOOL_REGISTRY` (`src/lib/ops/marc-tool-registry.ts`), validated in `marc-tool-preflight.ts` before `handleMarcTurn` runs the handler. Schema: `marc-tool-definition.ts`. See [MARC_TOOL_REGISTRY.md](./MARC_TOOL_REGISTRY.md).

Pattern borrowed from **cmnd-ai-api** `CMNDTool`: `argumentSchema`, `dangerous`, prerequisites. Stackwise uses:

| CMND | Stackwise |
| ---- | --------- |
| `argumentSchema` | `MarcFieldSpec[]` + `marcIntentFieldPayload` + `validateMarcIntentFields` |
| `dangerous` | `gate: "asks"` → Approvals |
| `prerequisites` | `env[]`, `requiresDatabase`, `runtime: "local_only"`, preflight checks |
| `runCmd` | `handleMarcTurn` branch per `MarcIntent` |
| Tool grouping | `MARC_INTEGRATION_GROUPS[].actionIds` ↔ `MarcToolDefinition.group` |

## Flow

1. `classifyMarcIntent(text)` → typed intent (parsed parameters live on the intent object, not free text).
2. `shouldRunMarcPreflight` when a contract exists for that intent type.
3. `marcIntentPreflight(intent)` → field types + env + runtime (Firecrawl prod, LinkedIn sync, Cal.com expiry).
4. On failure, Marc returns **Expected: …** (full contract spec) — **no handler, no API call**.
5. `buildMarcChatFacts` includes **all** contract summaries so the LLM does not invent parameters.

## Contract catalog

| Contract id | Intents | Gate | Parameters | Production notes |
| ----------- | ------- | ---- | ---------- | ---------------- |
| `calcom_status` | calcom_status | reads | — | Degrades without API key |
| `calcom_slots` | calcom_slots | reads | — | Needs API key + booking URL |
| `linkedin_status` | linkedin_status | reads | — | DB |
| `linkedin_inbox` | linkedin_inbox | reads | — | DB; synced rows only |
| `linkedin_inbox_sync` | linkedin_sync | reads | — | **local_only** (Mac / `GROWTH_LINKEDIN_SYNC=1`) |
| `linkedin_draft` | linkedin_draft | asks | hint?, revision? | OpenRouter optional |
| `linkedin_queue` | linkedin_queue | asks | — | Approvals paste-only |
| `discover_leads` | discover | does | — | Prod needs `FIRECRAWL_API_BASE` |
| `run_outreach` | run_outreach | asks | limit? (1–50) | Approval-only send |
| `send_followups` | send_followups | asks | — | Approval-only |
| `promote_crm` | promote_crm | does | hint?, count?, draftOutreach? | count ≤ 5 |
| `outreach_funnel` | outreach_funnel | reads | — | |
| `approval_decide` | approve, deny | asks | target | SMTP for email/agreement approve |
| `pipeline_summary` | pipeline | reads | — | |
| `move_deal_stage` | move_stage | does | hint, stage | stage enum |
| `agency_search` | agency_search | reads | query | 2–120 chars |
| `funnel_report` | funnel_report | reads | windowDays | 30 or 90 only |
| `project_status` | project_status | does | hint, status | status enum |
| `complete_milestone` | complete_milestone | does | hint | |
| `delivery_status` | delivery_status | reads | — | |
| `agency_journey` | agency_journey | reads | — | |
| `revenue_status` | revenue_status | reads | — | |
| `ingest_summary` | ingest_summary | reads | source | huginn \| freehire \| all |
| `integration_status` | integration_status | reads | — | |
| `instagram_status` | instagram_status | reads | — | No DM send |
| `instagram_inbox` | instagram_inbox | reads | — | Reply/promote in admin only |
| `operator_context` | operator_context | does | action, focus?, … | max lengths enforced |

Intents without a row (`status`, `standup`, `list_tools`, `work_plan`, `list_followups`, `inbox_triage`, `chat`) are operator UX only or pure LLM — no external contract.

Each contract may include **rules[]** (copied into facts) describing what Marc must never do (e.g. claim LinkedIn send, invent Cal.com slots).

## Adding a contract

1. Add `MarcToolDefinition` to `marc-tool-registry.ts` (intents, env, `parameters`, rules, runtime).
2. If new fields, extend `marcIntentFieldPayload` in `marc-intent-payload.ts`.
3. Implement or extend handler in `slack-ops.ts` / intent parser in `slack-intent.ts`.
4. Add the action id to `MARC_INTEGRATION_GROUPS` (or create a group).
5. Add preflight rules in `marc-tool-preflight.ts` when env/runtime is non-obvious.
6. Tests in `marc-tool-contracts.test.ts`.
7. Manual row in [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md) when signed off.

## Cal.com

See [CAL_COM.md](./CAL_COM.md). Slots intent **requires** `CAL_COM_API_KEY` + valid `NEXT_PUBLIC_CAL_COM_BOOKING_URL`; status degrades without API key.

## Related

- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md)
- `src/lib/ops/marc-tools.ts` — operator-facing tool list
- `formatMarcContractCatalog()` — compact id list for docs or admin