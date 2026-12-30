# Marc integration guide

End-to-end guide for adding a third-party capability Marc can call, and for
testing it before it ships. This consolidates
[MARC_PIECES.md](./MARC_PIECES.md),
[INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md),
[MARC_TOOL_REGISTRY.md](./MARC_TOOL_REGISTRY.md), and
[MARC_TOOL_CONTRACTS.md](./MARC_TOOL_CONTRACTS.md); those files remain the
reference for layout history, ship order, and the current contract catalog.
Current state and next steps: [MARC_CONTINUATION_PLAN.md](./MARC_CONTINUATION_PLAN.md).
Porting an existing piece from the Activepieces repo by hand?
[ACTIVEPIECES_PORTING_GUIDE.md](./ACTIVEPIECES_PORTING_GUIDE.md) maps
their concepts (actions, triggers, auth, props) onto Marc's.

Rule zero, from INTEGRATIONS_AND_MARC_TOOLS.md: **one integration at a
time**, only for a concrete agency need, smallest path first — one `reads`
action before any action that changes state or talks to a client.

## The two integration paths

| | In-repo piece | Remote extension host |
| --- | --- | --- |
| Code runs | In the Stackwise Worker | On the third party's own server |
| Trust | Trusted; reviewed like any repo code | Untrusted; never loaded into the Worker |
| Where it lives | `src/lib/ops/marc-pieces/community/<vendor>/` | Any HTTPS host implementing the contract below |
| Auth | Env vars on the Worker (`auth: { type: "env", keys }`) | `MARC_EXTENSION_API_BASE` + `MARC_EXTENSION_API_KEY`, sent as `x-api-key` |
| Tool ids | You choose, snake_case (`calcom_status`) | Derived: `ext_` + host tool name, non-alphanumerics → `_`, lowercased (`lookup-lead` → `ext_lookup_lead`) |
| Catalog | Static, assembled at startup | Fetched at runtime from `GET /marc-tools` (8s timeout) |
| Run | Direct function call | `POST /run-marc-tool` (30s timeout) |
| Natural-language routing | Yes, via intents (see below) | No — invoke by id or `tool:ext_*` chat syntax only |
| Examples today | Cal.com, Instagram, LinkedIn pieces | `remote-tools` piece (off until env is set) |

Choose **in-repo** when Stackwise owns the code and credentials and the
integration needs Neon, admin state, or NL routing. Choose **remote** when a
third party operates the tool, the code can't or shouldn't run in the
Worker, or you want to trial a tool without a deploy. There is exactly one
remote host slot today (one base URL + key pair); a second host needs code
changes, not just env.

### Gates

Every action declares how far Marc may go without an admin
(`MarcToolGate` in `src/lib/ops/marc-tool-definition.ts`):

| Gate | Meaning | Examples |
| --- | --- | --- |
| `reads` | Status, counts, summaries; no state change | `calcom_status`, `instagram_inbox` |
| `does` | Internal state change, no client-visible send | `promote_crm`, `move_deal_stage` |
| `asks` | Client-visible or risky; goes through Approvals | `run_outreach`, `send_followups` |

Default anything that sends email/DM or is otherwise client-visible to
`asks`. The gate is metadata Marc and the catalog surface; the runner is
still responsible for honouring it (e.g. creating an approval instead of
sending).

## Path A: in-repo piece, step by step

Reference implementation: `src/lib/ops/marc-pieces/community/cal-com/`.

### 1. Create the folder

```
src/lib/ops/marc-pieces/community/<vendor>/
  index.ts            # createMarcPiece({ id, displayName, auth, actions })
  actions/<name>.ts   # one createMarcPieceAction per callable action
```

### 2. Define each action

An action is a `definition` (metadata + contract) plus a `run` function
(`MarcPieceAction` in `src/lib/ops/marc-pieces/framework.ts`). Definition
fields (`MarcToolDefinition` in `src/lib/ops/marc-tool-definition.ts`):

| Field | Notes |
| --- | --- |
| `id` | Stable snake_case id. Used in tests, docs, invoke calls. Never rename after shipping. |
| `name`, `description` | Catalog label; description is copied into LLM facts, so state facts, not marketing. |
| `category` | `core` \| `integrations` \| `growth` \| `agency` \| `ops` |
| `group` | Integration bundle id; **must** exist in `MARC_INTEGRATION_GROUPS` (in `marc-tool-registry-legacy.ts`) with this action id in its `actionIds`, or registry tests fail. Create the group if needed. |
| `gate` | `reads` \| `asks` \| `does` (above). |
| `intents` | Intent types that route to this action. Each intent maps to at most one action. |
| `implementation` | `{ module: "slack-ops", intent: "<primary intent>" }` |
| `parameters` | `MarcFieldSpec[]`: `name`, `type` (`string`/`number`/`integer`/`boolean`/`email`/`uuid`/`date`), `required`, `enum`, `minLength`/`maxLength`, `minInteger`/`maxInteger`, `pattern`, `description`. Validated before the runner on the invoke path. |
| `env` | `[{ key, label, required }]` — preflight fails the turn with a clear message when a `required` key is unset; `required: false` means the tool degrades instead. |
| `requiresDatabase` | Preflight blocks with "DATABASE_URL is required" when no DB is configured. |
| `runtime` | `"local_only"` blocks the tool on the production Worker (preflight). |
| `longRunning` | Marks slow tools (see async pattern below). Metadata today; the invoke route awaits `reply.later()` when a runner returns one. |
| `examples`, `rules`, `operatorSummary` | Example phrases for manual testing; `rules` are production-safety lines copied into LLM facts ("never claim X"). |

### 3. Write the runner

```ts
run: async (ctx) => ({ text: "...", asked: null })
```

`ctx` is `MarcToolRunContext` (`src/lib/ops/marc-tool-runner.ts`):
`intent` (typed, parameters parsed onto it), `text` (raw operator text),
`pendingQuestion`, `context`, `approvalVia` (`"slack" | "admin"`),
`toolActionId`, and `arguments` — the structured arguments from a tool
invoke. Prefer reading parameters from `ctx.intent` for NL-routed tools and
`ctx.arguments` for invoke-only tools; both are populated on the invoke
path. Return a `MarcReply`: `{ text, asked }`, where `asked` is
`"approval" | "followups" | "linkedin_reply" | null`. Never throw for
expected failures (missing key, vendor down) — return text Marc can relay.

### 4. Register the piece

Add it to `MARC_COMMUNITY_PIECES` in
`src/lib/ops/marc-pieces/community/index.ts` (and re-export it like the
others). Assembly (`marc-pieces/assemble.ts`) merges piece actions over the
legacy registry/runners; same `id` → piece wins. If you migrated an action
out of the legacy files, delete the legacy definition/runner rows.

### 5. Wire routing

Structured invoke (`POST /api/admin/marc/tools/invoke`, `tool:<id> {...}`
chat syntax) works once the action is registered **and**
`marcIntentFromToolAction` in `src/lib/ops/marc-tool-invoke.ts` has a case
for its primary intent — otherwise invoke returns "not wired to an intent
yet". Add a case: parameterless intents join the existing fallthrough list;
parameterised intents map `args` onto the intent object (see
`agency_search`, `promote_crm`).

For natural-language routing ("check cal.com" in Slack/admin chat):

1. Add the intent variant to `MarcIntent` in `src/lib/ops/slack-intent.ts`
   (carry parsed parameters on the intent, e.g.
   `{ type: "agency_search"; query: string }`).
2. Add a classifier branch in `classifyMarcIntent` — narrow phrases, placed
   so they don't shadow existing intents.
3. If the intent carries parameters, add a case to
   `marcIntentFieldPayload` in `src/lib/ops/marc-intent-payload.ts` so
   preflight validates them against your `parameters` spec.

Preflight (`marc-tool-preflight.ts`) then runs automatically for intents
with a contract: field validation, `requiresDatabase`, `runtime`, required
`env`. Add bespoke checks there only when env/runtime is non-obvious
(Cal.com key expiry is the example).

## Path B: remote extension host contract

Implemented by `src/lib/ops/marc-pieces/community/remote-tools/index.ts`.
Configure on the Worker:

- `MARC_EXTENSION_API_BASE` — e.g. `https://tools.example.com` (no trailing slash needed)
- `MARC_EXTENSION_API_KEY` — sent as the `x-api-key` header on both calls
- Optional: `MARC_EXTENSION_TOOLS_PATH` (default `/marc-tools`),
  `MARC_EXTENSION_RUN_PATH` (default `/run-marc-tool`)

When base or key is unset, the piece registers no actions and Marc behaves
as if it doesn't exist.

### Catalog: `GET {base}/marc-tools`

Header: `x-api-key: <key>`. 8-second timeout. Non-200 or unreachable →
empty catalog (Marc degrades, nothing crashes). Response:

```json
{
  "tools": [
    {
      "name": "lookup-lead",
      "description": "Look up a lead by email",
      "gate": "reads",
      "jsonSchema": {
        "type": "object",
        "required": ["email"],
        "properties": {
          "email":   { "type": "string", "format": "email", "description": "Lead email" },
          "limit":   { "type": "integer", "minimum": 1, "maximum": 10 },
          "verbose": { "type": "boolean" }
        }
      }
    }
  ]
}
```

Per tool: `name` and `description` are required in practice; `gate` is
optional and defaults to `reads`; the schema may be under `jsonSchema` or
`parameters`. Schema mapping into Marc's field specs: `integer`, `number`,
`boolean` map directly; `format: "email"` / `"date"` map to those types;
everything else is `string`. `required`, `enum`, `minLength`, `maxLength`,
`minimum`, `maximum`, and `description` are preserved. Nested objects and
arrays are **not** supported — keep parameters flat scalars.

The Marc-side id is `ext_` + name with every run of non-`[a-z0-9_]`
characters replaced by `_`, lowercased: `lookup-lead` → `ext_lookup_lead`.
Pick host names that stay unique after that transform.

### Run: `POST {base}/run-marc-tool`

Headers: `x-api-key: <key>`, `Content-Type: application/json`.
30-second timeout. Request:

```json
{ "toolName": "lookup-lead", "props": { "email": "a@b.co", "limit": 3 } }
```

`toolName` is the host's original name, not the `ext_*` id. `props` are the
invoke arguments, already validated against the catalogued schema on the
Marc side — invalid arguments never reach your host; Marc replies
"Invalid tool arguments. …" instead.

Responses:

- Success: `200 { "text": "lead found" }` — `text` is relayed to the
  operator verbatim. A 200 without `text` is relayed as JSON.
- Failure: non-200 `{ "error": "what went wrong" }` — relayed as
  `error`, or `Remote tool <name> failed (<status>).` when absent.
- Timeout/network error: Marc replies `Failed to run <name>: <message>`.

### Security and reliability rules for hosts

- **Authenticate every request** by comparing `x-api-key` to your secret;
  serve over HTTPS only. The key is the whole trust boundary.
- **Never expect secrets in `props`.** Marc sends operator-supplied
  arguments only. Your host holds its own vendor credentials.
- **Idempotency:** `does`/`asks` tools may be retried by an operator who
  didn't see a reply. Make mutations idempotent or deduplicate on a
  natural key; there is no request-id in the contract today.
- **Stay inside 30s.** Do slow work asynchronously on your side and return
  a status text; see the async pattern below.
- **Gate honestly.** Declare `asks` for anything client-visible. Note the
  gate is currently surfaced in the catalog, not enforced with an approval
  step on the remote path — treat remote `asks`/`does` tools as
  operator-triggered only and keep them out of autonomous flows.
- Return operator-safe text: no stack traces, tokens, or raw vendor errors.

## Testing loop

### 1. Unit tests (no server, no network)

Mock `fetch` and stub env; the reference is
`src/lib/ops/marc-pieces/community/remote-tools/remote-tools.test.ts`,
which covers cataloguing, argument pass-through under the original tool
name, validation-before-run, unknown tools, the structured invoke path, and
`tool:ext_*` chat routing. For an in-repo piece, test the runner directly
with a fake context and mocked vendor client. Run:

```bash
npx vitest run src/lib/ops/marc-pieces src/lib/ops/marc-tool-registry.test.ts src/lib/ops/marc-tool-invoke.test.ts
```

Registry consistency tests (`marc-tool-registry.test.ts`) enforce: one
action per intent, every group `actionIds` entry exists, every registry
action has a runner, every action's `group` is a known group. If they fail,
your registration is incomplete — fix that before anything else.

### 2. Local invoke harness

With a server running (`npm run dev`, or `npm run build && npm run start`):

```bash
node scripts/marc-invoke.mjs --list
node scripts/marc-invoke.mjs calcom_status
node scripts/marc-invoke.mjs agency_search '{"query":"Acme"}'
node scripts/marc-invoke.mjs --base http://127.0.0.1:3099 ext_lookup_lead '{"email":"a@b.co"}'
```

The harness mints an admin session cookie from `ADMIN_SESSION_SECRET`
(same HMAC scheme as `e2e/helpers/admin-session.ts`; unset falls back to
the local-dev default, so it only works against local servers unless you
export the real secret). `--list` prints `GET /api/admin/marc/tools` —
check your action appears under `actions` (in-repo) or `extensionActions`
(remote), with the right gate and parameters. Exit code is non-zero on
HTTP errors.

For a remote host, point `MARC_EXTENSION_API_BASE` at your staging host (or
a local stub implementing the two endpoints) in the server's env, then
`--list` and invoke the `ext_*` id.

### 3. Marc chat syntax

In Slack DM or the admin Marc drawer, the same tools run via:

```
tool:calcom_status
tool:ext_lookup_lead {"email":"a@b.co"}
{"name":"agency_search","arguments":{"query":"Acme"}}
```

Plus natural language for intents you wired ("check cal.com").

### 4. Before deploy checklist

```text
[ ] Unit tests pass, including invalid-argument and vendor-down cases
[ ] Registry consistency tests pass (group, runner, intent uniqueness)
[ ] --list shows the action with correct gate + parameters
[ ] Harness invoke with valid args returns the expected text
[ ] Harness invoke with invalid/missing args fails validation, vendor untouched
[ ] Required env unset → preflight/degraded message, no crash, no stack trace
[ ] Gate behaviour checked: reads changes nothing; does is internal only;
    asks creates an approval and sends nothing by itself
[ ] NL phrase routes to the intent (if wired) and doesn't shadow other intents
[ ] Secrets only in Worker env / host env, never in code, props, or reply text
[ ] node scripts/check-no-secrets.mjs passes
```

## Template: in-repo piece with one required parameter

Copy-paste starting point — a `reads` action that looks something up by a
required query string. Rename `acme` throughout.

`src/lib/ops/marc-pieces/community/acme/actions/lookup.ts`:

```ts
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const acmeLookupAction = createMarcPieceAction({
  definition: {
    id: "acme_lookup",
    name: "Acme lookup",
    description: "Look up an Acme record by query. Read-only.",
    category: "integrations",
    group: "acme",
    gate: "reads",
    intents: ["acme_lookup"],
    implementation: { module: "slack-ops", intent: "acme_lookup" },
    examples: ["acme lookup widget", "tool:acme_lookup"],
    env: [{ key: "ACME_API_KEY", label: "Acme API key", required: true }],
    rules: ["Read-only; never write to Acme from this action."],
    parameters: [
      {
        name: "query",
        type: "string",
        required: true,
        minLength: 2,
        maxLength: 120,
        description: "Search query",
      },
    ],
  },
  run: async (ctx) => {
    const query =
      ctx.intent.type === "acme_lookup"
        ? ctx.intent.query
        : typeof ctx.arguments?.query === "string"
          ? ctx.arguments.query
          : "";
    const res = await fetch(
      `https://api.acme.example/lookup?q=${encodeURIComponent(query)}`,
      { headers: { Authorization: `Bearer ${process.env.ACME_API_KEY}` } },
    );
    if (!res.ok) {
      return { text: `Acme lookup failed (${res.status}).`, asked: null };
    }
    const json = (await res.json()) as { summary?: string };
    return { text: json.summary ?? "No Acme match.", asked: null };
  },
});
```

`src/lib/ops/marc-pieces/community/acme/index.ts`:

```ts
import { createMarcPiece } from "@/lib/ops/marc-pieces/framework";
import { acmeLookupAction } from "@/lib/ops/marc-pieces/community/acme/actions/lookup";

export const initAcmePiece = () =>
  createMarcPiece({
    id: "acme",
    displayName: "Acme",
    description: "Acme record lookup.",
    authors: ["stackwise"],
    auth: {
      type: "env",
      displayName: "Acme API key",
      keys: [{ key: "ACME_API_KEY", label: "Acme API key", required: true }],
    },
    actions: [acmeLookupAction],
  });

export const acmePiece = initAcmePiece();
```

Then the wiring:

1. Register `acmePiece` in `MARC_COMMUNITY_PIECES`
   (`marc-pieces/community/index.ts`).
2. Add a group to `MARC_INTEGRATION_GROUPS`
   (`marc-tool-registry-legacy.ts`):
   `{ id: "acme", name: "Acme", does: "Look up Acme records.", gate: "reads", actionIds: ["acme_lookup"] }`.
3. Intent: add `| { type: "acme_lookup"; query: string }` to `MarcIntent`
   and a classifier branch in `classifyMarcIntent`
   (`src/lib/ops/slack-intent.ts`), e.g. matching `/^acme lookup (.+)$/i`.
4. Invoke mapping: add to `marcIntentFromToolAction`
   (`src/lib/ops/marc-tool-invoke.ts`):
   `case "acme_lookup": return { type: "acme_lookup", query: asString(args.query) };`
5. Payload: add `case "acme_lookup": return { query: intent.query };` to
   `marcIntentFieldPayload` (`src/lib/ops/marc-intent-payload.ts`).

Its test, `src/lib/ops/marc-pieces/community/acme/acme.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";

import { acmeLookupAction } from "@/lib/ops/marc-pieces/community/acme/actions/lookup";

const ctx = {
  intent: { type: "acme_lookup", query: "widget" } as const,
  text: "acme lookup widget",
  pendingQuestion: null,
  approvalVia: "admin" as const,
  arguments: { query: "widget" },
};

describe("acme_lookup", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns the vendor summary", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ summary: "Widget: active" })),
    );
    const reply = await acmeLookupAction.run(ctx);
    expect(reply.text).toBe("Widget: active");
  });

  it("relays vendor failure as text instead of throwing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("nope", { status: 502 })),
    );
    const reply = await acmeLookupAction.run(ctx);
    expect(reply.text).toMatch(/failed \(502\)/);
  });
});
```

## Planned: async pattern for long-running integrations

**Not yet implemented** — this is the agreed direction, recorded so new
integrations don't bake in synchronous assumptions. Tools that take minutes
(agent work, batch jobs, human-in-the-loop outside Approvals) cannot fit
the 30s remote run timeout or a single chat turn. The pattern:

1. The action enqueues a job (Neon table) and immediately replies with an
   acknowledgement ("sent, I'll report back here").
2. A worker/agent polls the queue, does the work with its own tools and
   approval gates.
3. The result is posted back into the same Marc conversation as a new
   message.

`longRunning: true` on the definition and `MarcReply.later` are the
existing hooks this will build on. The first planned user is the Emma
bridge (`ask_emma`): Marc enqueues, Emma polls and works, reply lands in
the Marc conversation. Until that lands, keep every integration inside the
synchronous limits above and return status text for anything slow.

## Integration credentials store (not env vars)

**Implemented 2026-12-30** (migration `0049_integration_credentials.sql`,
numbered to avoid colliding with PR #4's 0047/0048; run
`npm run db:migrate:prod` after the Neon reset). Third-party auth does not
accumulate as Worker env vars. Env keeps only platform secrets (the
app/encryption secret, DATABASE_URL, session secrets); vendor credentials
live in Neon, encrypted, retrievable at run time.

What shipped:

- Table `integration_credentials`: `provider`, `kind`
  (`api_key` | `oauth` | `session_cookie` | `basic` | `custom`), `label`,
  `ciphertext` + `iv`, `metadata` JSONB, `expires_at`,
  `refresh_expires_at`, `status` (`active` | `expired` | `revoked` |
  `error`), `last_used_at`, `last_checked_at`, timestamps. Multiple rows
  per provider; one active row per provider+kind+label (save = replace).
- Encryption reuses the AES-GCM app-secret helper in
  `src/lib/growth/crypto.ts`, same as `growth_platform_credentials` and
  Instagram tokens.
- Service in `src/lib/integrations/credentials/credentials.ts`:
  `getIntegrationCredential(provider, kind?, label?)` returns the decrypted
  payload plus expiry state (`ok` | `expiring_soon` ≤14d | `expired` |
  `unknown`); `getIntegrationApiKey(provider)` convenience;
  `listIntegrationCredentials()` metadata only (never selects ciphertext);
  `upsertIntegrationCredential`, `revokeIntegrationCredential`,
  `markIntegrationCredentialExpired`. DB errors (unavailable, quota,
  unmigrated) degrade to the legacy env fallback instead of throwing.
- Env fallback map for migration: `cal-com`/`calcom` → `CAL_COM_API_KEY`
  (+ `CAL_COM_API_KEY_EXPIRES_AT`). Add entries as pieces migrate; remove
  them once the store row exists in prod.
- Payload shapes: api_key `{ apiKey }`, oauth
  `{ accessToken, refreshToken? }`, session_cookie
  `{ cookies: string | string[], userAgent? }` with
  `sessionCookieHeaders()` and `looksLikeSessionExpiry(response)`
  (401/403/login redirect → mark expired, prompt re-capture), basic
  `{ username, password }`, custom free-form object.
- First consumer: Cal.com client reads via the store with env fallback;
  `calcom_slots` preflight is store-aware (env key no longer required).
- Admin: `GET/POST /api/admin/integrations/credentials` (metadata list;
  write-only secret create/replace), `DELETE .../credentials/[id]`
  (revoke), and a Credentials store panel in Admin → Integrations.
  Secrets are never returned or logged.
- Marc `integration_status` appends credential health lines (provider,
  kind, label, status, days-to-expiry), never secret values.

Still to do:

- OAuth refresh execution per provider (tokens + expiries are stored and
  reported; no refreshers yet).
- Migrate `growth_platform_credentials` and Instagram token storage onto
  this table; migrate Slack/LinkedIn/other pieces off env.
- Test-connection action per provider in the admin panel.
