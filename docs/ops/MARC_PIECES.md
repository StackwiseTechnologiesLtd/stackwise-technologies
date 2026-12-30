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
| `getAsyncActions` | `piece.loadActions()` (`remote-tools` piece, optional) |
| `runAsyncAction` | `piece.runRemoteAction()` / `runMarcRemoteTool()` |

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
    remote-tools/
      index.ts          # optional HTTP tool catalog + run (env-gated)
```

Legacy rows not yet moved to a piece folder: `marc-tool-registry-legacy.ts` + `marc-tool-runners-legacy.ts`.

Assembled catalog: `marc-tool-registry.ts` + `marc-tool-runners.ts`.

## Instagram (in-repo — not Activepieces `instagram-business`)

Piece: `community/instagram/`. Meta webhooks + Graph on the Worker; Marc **reads** only until Phase A + **6.3** sign-off.

| Action | Gate | Notes |
| ------ | ---- | ----- |
| `instagram_status` | reads | Deliveries + connection |
| `instagram_inbox` | reads | Cached threads; reply/promote in admin |

## LinkedIn (shipped — not the official API)

Piece: `community/linkedin/`. This is **not** the Activepieces LinkedIn OAuth piece.

| Concern | Stackwise approach |
| ------- | ------------------- |
| Auth | Growth Connect browser session → cookies in Neon |
| Inbox | Playwright DOM sync (`local_only`); Worker reads `growth_linkedin_*` cache |
| Send | `asks` gate — Approvals + **operator paste** in linkedin.com |
| API | **None** — rules on every action forbid Marketing/Messaging API assumptions |

## Add another third party

1. Create `community/<vendor>/index.ts` with `auth` (env / remote / session notes).
2. Add `actions/*.ts` — each exports `createMarcPieceAction({ definition, run })`.
3. Register in `community/index.ts`.
4. Remove matching ids from legacy registry/runners when migrated.
5. Wire `slack-intent.ts` for NL routing (unchanged).

## Remote tools piece (optional)

In-repo integrations (Cal.com, LinkedIn, …) are the default. **`remote-tools`** is only for an external HTTP host you operate separately.

Set on the Worker:

- `MARC_EXTENSION_API_BASE` — e.g. `https://tools.your-agency.com`
- `MARC_EXTENSION_API_KEY` — sent as `x-api-key`

Optional paths (defaults):

- `MARC_EXTENSION_TOOLS_PATH` — `/marc-tools` → `{ tools: [{ name, description, jsonSchema }] }`
- `MARC_EXTENSION_RUN_PATH` — `/run-marc-tool` → POST `{ toolName, props }` → `{ text }`

When unset, the piece registers no actions. Dynamic catalog: `loadMarcPieceDynamicActions()` on `GET /api/admin/marc/tools` (`extensionActions`). Extension tools resolve from that runtime catalog by their `ext_*` id, receive the invoke arguments as `props` under the host's original tool name, and arguments are validated against the catalogued JSON schema before the run — invalid input never reaches the host. Invoke via `POST /api/admin/marc/tools/invoke`, `tool:ext_<name> {…}` chat syntax, or `node scripts/marc-invoke.mjs ext_<name> '{…}'`.

Full contract, security rules, template piece, and testing loop: **[MARC_INTEGRATION_GUIDE.md](./MARC_INTEGRATION_GUIDE.md)**.

## Related

- [MARC_TOOL_REGISTRY.md](./MARC_TOOL_REGISTRY.md)
- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md)