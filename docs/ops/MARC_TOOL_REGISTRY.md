# Marc tool registry

Single source of truth for Marc **actions** (CMND `builtInToolSet`). Schema: `src/lib/ops/marc-tool-definition.ts`. Data: `src/lib/ops/marc-tool-registry.ts`.

## Layers

| Layer | File | Purpose |
| ----- | ---- | ------- |
| Schema | `marc-tool-definition.ts` | `MarcToolDefinition`, parameters, JSON schema export |
| Actions | `marc-tool-registry.ts` | `MARC_TOOL_REGISTRY` — one row per callable action |
| Groups | `marc-tool-registry.ts` | `MARC_INTEGRATION_GROUPS` — operator UI (`formatMarcTools`) |
| Validation | `marc-tool-contracts.ts`, `marc-tool-preflight.ts` | Preflight before `handleMarcTurn` |
| Routing | `slack-intent.ts` | Natural language → intent |
| Execution | `slack-ops.ts` | `implementation.intent` switch branch |

## Where tools live

Third-party layout (Activepieces-style): **[MARC_PIECES.md](./MARC_PIECES.md)** → `src/lib/ops/marc-pieces/community/`.

| File | Role |
| ---- | ---- |
| **`marc-pieces/community/*/index.ts`** | **Piece** per vendor (auth + actions) |
| **`marc-pieces/community/index.ts`** | Barrel (like CMND `community/index.ts`) |
| **`marc-tool-registry.ts`** | Assembled metadata (pieces + legacy) |
| **`marc-tool-runners.ts`** | Assembled `run` map |
| **`marc-tool-registry-legacy.ts`** | Rows not migrated to a piece yet |
| `marc-tool-definition.ts` | Schema + `defineMarcTool()` helper |
| `marc-tool-runner.ts` | `MarcToolRunContext`, dispatch |
| `marc-tool-invoke.ts` | LLM function parse + intent build |
| `marc-tool-run.ts` | `invokeMarcTool` / `invokeMarcIntent` |
| `slack-intent.ts` | Natural language → intent |
| `slack-ops.ts` | `handleMarcTurn` orchestration (preflight → runners → chat) |

## Three ways to run

1. **Natural language (intent)** — `handleMarcTurn({ text: "next slots" })` → `classifyMarcIntent`.
2. **Mimicked LLM function in chat** — send `tool:calcom_slots` or `{"name":"calcom_slots","arguments":{}}` as `text`.
3. **Structured API** — `POST /api/admin/marc/tools/invoke` with `{ "action": "calcom_slots", "arguments": {} }`, or `POST /api/admin/marc` with `{ "tool": "calcom_slots", "arguments": {} }`. Raw intent: `{ "intent": { "type": "pipeline" } }` on the invoke route.

## Inspect the registry

- **Admin API:** `GET /api/admin/marc/tools` → `groups`, `actions`, `functions` (OpenRouter-style), `registryFile` path.
- **Code:** `listMarcToolCatalog()` / `listMarcLlmFunctionDefinitions()`.

## Add an action manually

Copy this template into `MARC_TOOL_REGISTRY` in `marc-tool-registry.ts`:

```ts
{
  id: "my_integration_ping",
  name: "My integration ping",
  description: "Read-only health check against vendor X.",
  category: "integrations",
  group: "my_vendor", // must exist in MARC_INTEGRATION_GROUPS
  gate: "reads",
  intents: ["my_vendor_ping"],
  implementation: { module: "slack-ops", intent: "my_vendor_ping" },
  examples: ["ping my vendor", "my vendor status"],
  requiresDatabase: true,
  env: [{ key: "MY_VENDOR_API_KEY", label: "Vendor API key", required: true }],
  rules: ["Read-only; never write to vendor from this action."],
  parameters: [
    {
      name: "region",
      type: "string",
      required: false,
      enum: ["eu", "us"],
      description: "Defaults to eu.",
    },
  ],
},
```

Then:

1. Add `my_vendor_ping` to `MarcIntent` in `slack-intent.ts` and a classifier phrase.
2. Implement `run` in `marc-tool-runners.ts` under the same `id`.
3. Map payload fields in `marc-intent-payload.ts` if the intent carries parameters.
4. Add the action id to `MARC_INTEGRATION_GROUPS` (new group or existing `actionIds`).
5. Tests in `marc-tool-registry.test.ts`.

`gate: "asks"` ≈ CMND `dangerous: true` (client-visible or send).

## Related

- [MARC_TOOL_CONTRACTS.md](./MARC_TOOL_CONTRACTS.md) — preflight flow and catalog table
- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md) — one integration at a time