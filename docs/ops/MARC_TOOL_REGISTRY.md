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

## Inspect the registry

- **Admin API:** `GET /api/admin/marc/tools` (session required) → `{ groups, actions }` with JSON Schema parameters.
- **Code:** `listMarcToolCatalog()` from `marc-tool-contracts.ts`.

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
2. Handle in `handleMarcTurn` in `slack-ops.ts`.
3. Map payload fields in `marc-intent-payload.ts` if the intent carries parameters.
4. Add the action id to `MARC_INTEGRATION_GROUPS` (new group or existing `actionIds`).
5. Tests in `marc-tool-registry.test.ts`.

`gate: "asks"` ≈ CMND `dangerous: true` (client-visible or send).

## Related

- [MARC_TOOL_CONTRACTS.md](./MARC_TOOL_CONTRACTS.md) — preflight flow and catalog table
- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md) — one integration at a time