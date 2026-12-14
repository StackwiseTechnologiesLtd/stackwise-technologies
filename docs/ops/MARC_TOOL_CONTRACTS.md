# Marc tool contracts (CMND-style)

Marc does not call integrations with guessed shapes. Each **intent that touches an external system** has a contract in `src/lib/ops/marc-tool-contracts.ts` (fields + env), validated in `marc-tool-preflight.ts` before `handleMarcTurn` runs the handler.

Pattern borrowed from **cmnd-ai-api** `CMNDTool`: `argumentSchema`, `dangerous`, prerequisites. Stackwise uses:

| CMND | Stackwise |
| ---- | --------- |
| `argumentSchema` | `MarcFieldSpec[]` + `validateMarcIntentFields` |
| `dangerous` | `gate: "asks"` → Approvals |
| `prerequisites` | `env[]`, `requiresDatabase`, preflight checks |
| `runCmd` | `handleMarcTurn` branch per `MarcIntent` |

## Flow

1. `classifyMarcIntent(text)` → typed intent.
2. `marcIntentPreflight(intent)` → field types + env + Cal.com expiry.
3. On failure, Marc returns **Expected: …** (contract spec) — no API call.
4. Chat facts include contract summaries so the LLM does not invent parameters.

## Adding a contract

1. Add `MarcToolContract` to `MARC_TOOL_CONTRACTS` (intents, env, fields).
2. Implement handler in `slack-ops.ts` if new intent.
3. Extend `validateMarcIntentFields` payload mapping for new intent shapes.
4. Add preflight rules in `marc-tool-preflight.ts` if needed.
5. Test in `marc-tool-contracts.test.ts`.
6. Manual row in [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md) when signed off.

## Cal.com

See [CAL_COM.md](./CAL_COM.md). Slots intent **requires** `CAL_COM_API_KEY` + valid `NEXT_PUBLIC_CAL_COM_BOOKING_URL`; status degrades without API key.

## Related

- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md)
- `src/lib/ops/marc-tools.ts` — operator-facing tool list