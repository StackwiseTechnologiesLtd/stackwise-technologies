# Marc pieces (Activepieces / CMND layout)

Third-party Marc tools live as **pieces** under `src/lib/ops/marc-pieces/community/`, similar to:

`cmnd-ai-api/src/services/tools/activepieces/community/*/src/index.ts`

We do **not** import the Activepieces framework or community monolith. Stackwise uses a thin in-repo mirror:

| Activepieces / CMND | Stackwise |
| ------------------- | --------- |
| `createPiece` | `createMarcPiece` |
| `PieceAuth` | `MarcPieceAuth` (`env` or `remote`) |
| `createAction` + `run` | `createMarcPieceAction({ definition, run })` |
| `community/index.ts` barrel | `marc-pieces/community/index.ts` |
| `getAsyncActions` | `piece.loadActions()` (see `cmnd-extension` piece) |
| `runAsyncAction` | `piece.runRemoteAction()` / `runMarcExtensionTool` |

## Layout

```
src/lib/ops/marc-pieces/
  framework.ts          # createMarcPiece, types
  assemble.ts           # merge pieces + legacy registry/runners
  community/
    index.ts            # MARC_COMMUNITY_PIECES (register here)
    cal-com/
      index.ts          # piece + auth
      actions/
        status.ts
        slots.ts
    cmnd-extension/
      index.ts          # remote CMND-style API
```

Legacy rows not yet moved to a piece folder: `marc-tool-registry-legacy.ts` + `marc-tool-runners-legacy.ts`.

Assembled catalog: `marc-tool-registry.ts` + `marc-tool-runners.ts`.

## Add a third party (e.g. LinkedIn)

1. Create `community/linkedin/index.ts` with `auth` (env keys / OAuth notes).
2. Add `actions/*.ts` — each exports `createMarcPieceAction({ definition, run })`.
3. Register `linkedinPiece` in `community/index.ts`.
4. Remove matching ids from legacy registry/runners when migrated.
5. Wire `slack-intent.ts` for NL routing (unchanged).

## Remote extension host (CMND-style)

Set on the Worker:

- `MARC_EXTENSION_API_BASE` — e.g. `https://extensions.example.com`
- `MARC_EXTENSION_API_KEY` — sent as `x-api-key`

Optional paths (defaults shown):

- `MARC_EXTENSION_TOOLS_PATH` — `/marc-tools` → `{ tools: [{ name, description, jsonSchema }] }`
- `MARC_EXTENSION_RUN_PATH` — `/run-marc-tool` → POST `{ toolName, props }` → `{ text } }`

Same shape as CMND `getAsyncActions` / `runAsyncAction` in `community/cmnd/src/index.ts`.

Dynamic tools are loaded via `loadMarcPieceDynamicActions()` (admin catalog / future cron).

## Related

- [MARC_TOOL_REGISTRY.md](./MARC_TOOL_REGISTRY.md)
- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md)