# Porting Activepieces pieces into Marc by hand

How to copy a piece (tools/actions/triggers) from the
[Activepieces repo](https://github.com/activepieces/activepieces) into the
Stackwise Marc setup manually, and test it. This is a companion to
[MARC_INTEGRATION_GUIDE.md](./MARC_INTEGRATION_GUIDE.md), which covers the
Marc side (piece shape, registration, gates, testing loop) in full; this
guide covers the translation from Activepieces concepts to Marc concepts.
Read the integration guide first if you haven't.

The one-sentence version: **you are not installing the piece, you are
re-implementing one action at a time** in Marc's smaller framework, using
the upstream code as the reference for endpoints, auth, parameters, and
edge cases. Marc has no Activepieces runtime, no flow engine, and no
connection store, so a whole-piece copy never works; a one-action port
usually takes under an hour.

## 1. Orientation: where pieces live upstream

Every community piece is a folder:

```
packages/pieces/community/<name>/
  package.json            # deps — check these before anything else (section 6)
  README.md
  src/
    index.ts              # createPiece({ displayName, auth, actions, triggers })
    lib/
      auth.ts             # PieceAuth.* definition (sometimes inline in index.ts)
      actions/
        index.ts          # array of actions (+ often createCustomApiCallAction)
        <action>.ts       # one createAction per file
      triggers/
        index.ts
        <trigger>.ts      # one createTrigger per file
      common/
        client.ts         # HTTP helper, base URL, API versions, error mapping
        index.ts          # shared constants/enums
      output-schemas.ts   # UI field metadata for action outputs (dropped in Marc)
```

Browse on GitHub, or clone sparse so you only pull the pieces you need
(the full repo is large):

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/activepieces/activepieces
cd activepieces
git sparse-checkout set packages/pieces/community/cal-com packages/pieces/framework
```

Swap `cal-com` for the piece you want. Adding
`packages/pieces/framework` gives you the `Property`/`PieceAuth` type
definitions to read when a prop type is unfamiliar.

### License

Content outside `packages/ee/` and `packages/server/api/src/app/ee` is
MIT ("MIT Expat", see the repo root `LICENSE`). Community pieces are
therefore copyable, with two conditions:

- Keep the copyright and permission notice with any substantial copied
  code. In practice: put an attribution comment at the top of files that
  contain copied/adapted upstream code, e.g.
  `// Adapted from Activepieces piece-cal-com (MIT, © Activepieces Inc. and contributors)`.
- **Never copy from `packages/ee/`** or `packages/server/api/src/app/ee` —
  that code is under a separate commercial license. Community pieces under
  `packages/pieces/community/` are fine.

Also check the piece's own `package.json` dependencies: a piece can depend
on third-party npm packages with their own licenses (and sizes — section 6).

### Picking what to port

- Port **one action at a time**, smallest `READ`/`SEARCH` action first
  (rule zero from the integration guide). A piece with 25 actions does not
  mean Marc needs 25 tools; port what a concrete agency need asks for.
- Check what Marc already has before porting. Example: the Stackwise
  Cal.com piece (`src/lib/ops/marc-pieces/community/cal-com/`) already has
  `calcom_status` and `calcom_slots`, hand-written against
  `src/lib/integrations/cal-com.ts` — upstream `list-bookings` is **not**
  ported yet, which is why it's the worked example in section 3.
- Read `lib/auth.ts` first. If auth is `PieceAuth.OAuth2`, stop and read
  the auth row in the mapping table before investing more time.

## 2. Concept mapping: Activepieces → Marc

> **Credentials store (implemented 2026-12-30):** vendor credentials live
> in the encrypted `integration_credentials` table in Neon (API keys,
> OAuth tokens, session cookies with expiry), retrieved at run time via
> `getIntegrationCredential` / `getIntegrationApiKey` in
> `src/lib/integrations/credentials/credentials.ts`; see "Integration
> credentials store" in MARC_INTEGRATION_GUIDE.md. That is the primary
> path for new ports: add the credential in Admin → Integrations, read it
> through the helper. The env mapping below is the legacy fallback for
> pieces not yet migrated.

| Activepieces | Marc | Notes |
| --- | --- | --- |
| `createPiece({ displayName, description, logoUrl, authors, minimumSupportedRelease, categories, auth, actions, triggers })` | `createMarcPiece({ id, displayName, description, logoUrl, authors, minimumSupportedRelease, auth, actions })` in `marc-pieces/community/<vendor>/index.ts` | No `categories`, no `triggers` array (section 4). You must add an `id`; upstream pieces don't declare one (the folder/package name is the id). |
| `createAction({ name, displayName, description, props, run })` | `createMarcPieceAction({ definition, run })` | `name` → `definition.id` (keep snake_case; upstream names like `calcom_list_bookings` already fit). `displayName` → `definition.name`. |
| `createTrigger(...)` | Nothing — no trigger runtime | Convert per section 4. |
| `PieceAuth.SecretText` | One env key: `auth: { type: "env", keys: [{ key: "VENDOR_API_KEY", label, required: true }] }`, read via `process.env.VENDOR_API_KEY` | Cal.com upstream is exactly this; Stackwise already maps it to `CAL_COM_API_KEY`. |
| `PieceAuth.BasicAuth` | Two env keys (username + password), build the `Authorization: Basic …` header yourself with `btoa` | No helper; it's three lines. |
| `PieceAuth.CustomAuth` with `props` of SecretText fields | One env key per prop | Slack upstream's bot-token auth (`botToken`/`userToken`) maps to e.g. `SLACK_BOT_TOKEN`/`SLACK_USER_TOKEN`. Drop the `validate` callback; preflight env checks replace it. |
| `PieceAuth.OAuth2` | **No equivalent.** Marc has no OAuth connection store, no token refresh, no consent flow | Options: (a) if the vendor also offers a static API key/bot token, use that as env (Slack does); (b) manually obtain an access token once and store it in env, accepting it expires; (c) don't port that piece. Refresh-token handling would be new infrastructure — treat as its own project, not a port. |
| `context.auth` (string for SecretText, object for OAuth2/CustomAuth) | `process.env.<KEY>` inside the runner | The runner reads env directly; there is no auth object in `MarcToolRunContext`. |
| `context.propsValue` | `ctx.arguments` (structured invoke) and/or fields on `ctx.intent` (NL routing) | See integration guide, "Write the runner". Rename props to Marc parameter names as you map them. |
| `context.store` (per-flow key/value) | **Not available** | If you truly need persistence (cursors, dedupe ids), use a Neon table via the existing DB layer — and count the Neon cost (section 4). Most actions don't need it. |
| `context.files.write(...)` | **Not available** | Marc returns text. For file-producing actions, return a URL or upload to R2 with existing Stackwise code; don't port file outputs as-is. |
| `httpClient.sendRequest` / `HttpMethod` / `AuthenticationType` from `@activepieces/pieces-common` | Global `fetch` | Rewrite the request: URL + query via `URL`/`URLSearchParams`, headers object, `signal: AbortSignal.timeout(...)`. Existing Stackwise vendor clients (e.g. `src/lib/integrations/cal-com.ts`) already show the shape. |
| `HttpError` + upstream error mapping (`mapCalError` etc.) | Check `response.ok`, parse the error body, return `{ text: "Vendor failed (status): message", asked: null }` | Keep upstream's status-specific messages (403/404/429 wording is usually good); Marc runners return text instead of throwing for expected failures. |
| `classification: 'READ'` / `'SEARCH'` | `gate: "reads"` | |
| `classification: 'WRITE'` | `gate: "does"` if internal-only, `gate: "asks"` if client-visible (sends a message/email, books, charges) | Judge by effect, not by the upstream label. A WRITE that messages a client is `asks` in Marc even though upstream calls it WRITE. |
| `classification: 'DESTRUCTIVE'` | `gate: "asks"`, always | Deletes/cancels go through Approvals or don't ship. |
| `audience: 'ai'`, `aiMetadata.description`, `aiMetadata.idempotent` | Fold into `definition.description`, `rules`, `examples` | `aiMetadata.description` is often the best description text in the file — reuse it. Idempotency has no Marc field; note it in `rules` if it matters. |
| `outputSchema` (`output-schemas.ts`) | Dropped | Marc returns operator text, not structured output. Use the schema as documentation of the response fields when writing your formatter. |
| `createCustomApiCallAction({...})` in `actions/index.ts` | Skip it | It's a generic "call any endpoint" escape hatch for flow builders. Marc tools are specific and gated; a raw API-call tool defeats that. |
| `Property.MarkDown` info props | Dropped (or `definition.description`/`rules`) | Marc has no per-action form UI to render it in. |
| `minimumSupportedRelease` | Keep the field, set it to the Stackwise release (`"0.2.0"` in existing pieces) | It's metadata in both frameworks. |
| `authors` | `authors: ["stackwise"]` plus attribution comment for copied code | Don't list upstream authors as Marc piece authors; credit them in the file header instead. |

### Property types → `MarcFieldSpec`

Marc parameters are flat scalars only
(`string`/`number`/`integer`/`boolean`/`email`/`uuid`/`date`, plus
`enum`, length and integer bounds, `pattern`). Mapping:

| Upstream `Property.*` | Marc `type` | Notes |
| --- | --- | --- |
| `ShortText`, `LongText`, `RichText` | `string` (+ `minLength`/`maxLength`) | Rich text formatting is lost; Marc passes plain text. |
| `Number` | `number`, or `integer` + `minInteger`/`maxInteger` when it's a count/id/limit | Upstream `Number` doesn't distinguish; decide from usage (ids and limits are integers). |
| `Checkbox` | `boolean` | |
| `StaticDropdown` | `string` + `enum: [...]` (the option **values**, not labels) | Cal.com `status` in section 3 is the example. |
| `StaticMultiSelectDropdown` | No equivalent | Accept a comma-separated `string` and split in the runner, or port one value at a time. Document it in the parameter description. |
| `Dropdown` (dynamic, options fetched via `options` callback using auth) | `string` (free text) | Marc cannot fetch options at form time — there is no form. If the id space is opaque, port the corresponding list action first so the operator (or Marc) can look ids up, and say so in `description` (upstream does this too: "Get this from List Teams"). |
| `DynamicProperties` | No equivalent | Flatten the fields you actually need into static parameters; drop the rest. |
| `DateTime` | `date` for a plain date, otherwise `string` with an ISO-8601 `pattern`/description | Marc `date` validates a date; timestamps with time/offset are safer as described strings. Cal.com's `after_start`/`before_end` are upstream `ShortText` ISO timestamps — keep them strings. |
| `DateRange` | Two parameters (`*_after`, `*_before`) | |
| `Array`, `Object`, `Json` | No equivalent | Flatten to scalars, or accept a JSON `string` and parse+validate in the runner. Prefer flattening; JSON-string params are a last resort and must be size-capped. |
| `File` | No equivalent | Skip the action or accept a URL string if the vendor API supports fetching by URL. |
| `SecretText` as a prop | Never a parameter | Secrets belong in env (auth), not in tool arguments that get logged in chat. If upstream takes a secret as a prop, move it to env. |
| `MarkDown` | Dropped | Display-only upstream. |
| `defaultValue` | No Marc field | Apply the default in the runner (`args.limit ?? 50`) and state it in `description`. |
| `required: true` | `required: true` | Validated before the runner on the invoke path. |
| `displayName` / `description` | `description` | Merge both into one operator-facing line. |

## 3. Worked example: porting one action by hand

Example: upstream Cal.com `calcom_list_bookings`
(`packages/pieces/community/cal-com/src/lib/actions/list-bookings.ts`),
ported as Marc action `calcom_bookings`. This action is **not** in Marc
yet — the existing Stackwise Cal.com piece has only `calcom_status` and
`calcom_slots` — and it's a good first port: `classification: 'SEARCH'`
(→ `reads`), SecretText auth already mapped to `CAL_COM_API_KEY`, no
writes. The steps below are the general recipe; the code is the result.

### Step 1: read the upstream action and its client

From `list-bookings.ts` note: the props (status dropdown, attendee
email/name, event type id, team id, date range, limit clamped 1–100,
cursor), and that `run` delegates to
`calcomCommon.calRequestPaginated({ method: GET, path: '/bookings',
version: '2026-05-01', query: {...} })`, returning
`{ bookings, nextCursor, hasMore }`.

From `lib/common/client.ts` note what to keep: base URL
`https://api.cal.com/v2`, `Authorization: Bearer <key>`,
`cal-api-version` header per endpoint, envelope `{ status, data,
pagination }`, and the error mapping. What to drop: everything imported
from `@activepieces/pieces-common` (`httpClient`, `HttpMethod`,
`AuthenticationType`, `HttpError`) — that's the framework, and it must not
be imported into Stackwise (section 6).

### Step 2: check for an existing Stackwise client first

Before copying `client.ts`, look for `src/lib/integrations/<vendor>.ts`.
Cal.com already has one: `src/lib/integrations/cal-com.ts` with a private
`calComRequest` helper (Bearer auth, `cal-api-version`, 12s timeout,
`{ ok, data } | { ok, error }` result) used by `listCalComEventTypes`
and `getCalComAvailableSlots`. Extend that file instead of creating a
parallel client. One gap to know: `calComRequest` returns only `data`,
discarding the envelope's `pagination`, so a first port either accepts
"first page only, capped by limit" (fine for Marc text) or adds a
paginated sibling helper. Start with first-page-only; add cursor support
only if an operator actually needs page two.

Add to `src/lib/integrations/cal-com.ts`:

```ts
// Adapted from Activepieces piece-cal-com list-bookings (MIT, © Activepieces Inc. and contributors)

export type CalComBooking = {
  id: number;
  uid: string;
  title: string;
  status: string;
  start: string;
  end: string;
  attendees?: Array<{ name?: string; email?: string }>;
};

export async function listCalComBookings(input: {
  status?: string;
  attendeeEmail?: string;
  limit?: number;
}): Promise<CalComBooking[] | { error: string }> {
  const limit = Math.min(Math.max(input.limit ?? 10, 1), 100);
  const result = await calComRequest<CalComBooking[]>("/bookings", {
    apiVersion: "2026-05-01", // upstream versions.bookingsList
    query: {
      status: input.status ?? "",
      attendeeEmail: input.attendeeEmail ?? "",
      limit: String(limit),
    },
  });
  if (!result.ok) return { error: result.error };
  return result.data;
}
```

Keep the upstream API-version string for the endpoint — Cal.com versions
endpoints independently, and the upstream `versions` map in `client.ts`
is the record of which version each action was written against. Copy the
version, not the whole client. (If there is no existing Stackwise client,
create `src/lib/integrations/<vendor>.ts` in this same shape: env key
reader, one request helper returning `{ ok, data } | { ok, error }`,
typed functions per endpoint. Keep copied helper code minimal and
attributed.)

Trim the prop list to what Marc needs. Upstream has nine props; the port
keeps three (`status`, `attendee_email`, `limit`). Dropping props is
normal — you can add them later; every parameter you ship is surface
Marc and the operator have to understand.

### Step 3: write the Marc action

`src/lib/ops/marc-pieces/community/cal-com/actions/bookings.ts`,
following the existing `status.ts`/`slots.ts` conventions:

```ts
import { listCalComBookings } from "@/lib/integrations/cal-com";
import { createMarcPieceAction } from "@/lib/ops/marc-pieces/framework";

export const calComBookingsAction = createMarcPieceAction({
  definition: {
    id: "calcom_bookings",
    name: "Cal.com bookings",
    description:
      "List Cal.com bookings, optionally filtered by status or attendee email. Read-only.",
    category: "integrations",
    group: "calcom",
    gate: "reads", // upstream classification: 'SEARCH'
    intents: ["calcom_bookings"],
    implementation: { module: "slack-ops", intent: "calcom_bookings" },
    examples: ["cal.com bookings", "upcoming bookings", "tool:calcom_bookings"],
    env: [{ key: "CAL_COM_API_KEY", label: "Cal.com API key", required: true }],
    rules: [
      "Read-only; never cancel or reschedule from this action.",
      "Only report bookings the API returned; do not invent attendees or times.",
    ],
    parameters: [
      {
        name: "status",
        type: "string",
        enum: ["upcoming", "recurring", "past", "cancelled", "unconfirmed"],
        description: "Booking status filter (default: all)",
      },
      {
        name: "attendee_email",
        type: "email",
        description: "Only bookings for this attendee",
      },
      {
        name: "limit",
        type: "integer",
        minInteger: 1,
        maxInteger: 100,
        description: "Max bookings to list (default 10)",
      },
    ],
  },
  run: async (ctx) => {
    const args = ctx.arguments ?? {};
    const bookings = await listCalComBookings({
      status: typeof args.status === "string" ? args.status : undefined,
      attendeeEmail:
        typeof args.attendee_email === "string" ? args.attendee_email : undefined,
      limit: typeof args.limit === "number" ? args.limit : undefined,
    });
    if (!Array.isArray(bookings)) {
      return { text: `Cal.com bookings failed: ${bookings.error}`, asked: null };
    }
    if (bookings.length === 0) {
      return { text: "No Cal.com bookings match.", asked: null };
    }
    const lines = bookings.map((b) => {
      const who = b.attendees?.map((a) => a.name ?? a.email).filter(Boolean).join(", ");
      return `• ${b.start} — ${b.title} (${b.status})${who ? ` with ${who}` : ""}`;
    });
    return { text: `Cal.com bookings:\n${lines.join("\n")}`, asked: null };
  },
});
```

Translation decisions visible in that code, which generalise:

- **Output is text, not the upstream return value.** Upstream returns
  `{ bookings, nextCursor, hasMore }` for the next flow step; Marc
  formats the few fields an operator reads (start, title, status,
  attendees — field names taken from upstream `output-schemas.ts`
  `bookingFields`) and drops the rest. Cap list length via `limit`;
  chat text is not a data dump.
- **Errors return text.** Upstream throws mapped errors for the flow
  engine to surface; the Marc runner returns `{ text, asked: null }`.
- **Auth is env.** `context.auth` (the SecretText value) became
  `process.env.CAL_COM_API_KEY` inside the client, declared in
  `definition.env` so preflight fails cleanly when unset.
- **Props are renamed only where Marc conventions differ.** Upstream
  snake_case prop names (`attendee_email`) already fit Marc parameters;
  the client function takes camelCase and maps to the API's query names
  (`attendeeEmail`), exactly as upstream `run` did.

### Step 4: register and wire (per the integration guide)

1. Add `calComBookingsAction` to `actions` in
   `marc-pieces/community/cal-com/index.ts`. (New vendor: also register
   the piece in `MARC_COMMUNITY_PIECES`.)
2. Add `"calcom_bookings"` to the `calcom` group's `actionIds` in
   `MARC_INTEGRATION_GROUPS` (`marc-tool-registry-legacy.ts`), or
   registry tests fail.
3. Intent: add `| { type: "calcom_bookings" }` to `MarcIntent` and a
   classifier branch in `classifyMarcIntent`
   (`src/lib/ops/slack-intent.ts`), e.g. matching
   `/\b(cal\.?com )?bookings\b/i` placed so it doesn't shadow
   `calcom_status`/`calcom_slots` phrases.
4. Invoke mapping: add `"calcom_bookings"` to the parameterless
   fallthrough list in `marcIntentFromToolAction`
   (`src/lib/ops/marc-tool-invoke.ts`). Parameters still reach the runner
   via `ctx.arguments` on the invoke path; NL turns run with defaults.
   If you later want NL-parsed parameters (e.g. "bookings for
   a@b.co"), carry them on the intent and add a `marcIntentFieldPayload`
   case instead — see the integration guide.
5. Test it (section 5) before calling it done.

That is the whole port. The same five steps work for any upstream action;
only step 2 (client) and the parameter mapping change per vendor.

## 4. Triggers: there is no trigger runtime

Upstream triggers (`createTrigger`, `TriggerStrategy.WEBHOOK` /
`APP_WEBHOOK` / polling) assume a flow engine that registers listeners,
stores state, and starts flows. Marc has none of that. A trigger ports
as one of two Stackwise patterns, depending on strategy:

### (a) WEBHOOK / APP_WEBHOOK → a Next webhook route

Create `src/app/api/webhooks/<vendor>/route.ts`, following the existing
routes (`paystack/route.ts` is the template: thin route delegating to a
handler in `src/lib/<vendor>/webhook.ts`). The handler must:

1. **Read the raw body first** (`await request.text()`) and **verify the
   signature** against it before parsing, exactly like
   `handlePaystackWebhookRequest` verifies `x-paystack-signature` and
   returns 401 on mismatch. Use whatever the vendor signs with (shared
   secret header, HMAC) and store the secret in env. If the vendor
   doesn't sign, treat the payload as untrusted: re-fetch the resource
   from the vendor API by id before acting on it (Paystack handler does
   this too via `verifyPaystackTransaction`).
2. **Dedupe.** Vendors retry webhooks. Key on the vendor event id (or
   resource id + event type + timestamp) and make handling idempotent —
   a Neon row with a unique constraint, or an upsert that no-ops on
   repeat. Upstream gets this from the flow engine; you don't.
3. **Hand off to Marc-shaped outcomes**, not flows: create an approval,
   post a message, or write a DB row Marc reads later. Keep the route
   fast and return 200 once verified and recorded; slow follow-up work
   belongs in the existing background patterns, not in the webhook
   response.
4. Return 200 for event types you ignore (after signature check), so the
   vendor doesn't retry or disable the endpoint.

What happens to the upstream trigger parts:

- `onEnable` (register webhook with vendor, store the returned id via
  `context.store`) → **one-time manual registration**: after deploy, run
  the same registration call yourself with curl or a small admin action,
  using the production URL as `subscriberUrl`. For Cal.com that is
  `POST https://api.cal.com/v2/webhooks` with
  `{ triggers: ["BOOKING_CREATED"], subscriberUrl: "https://stackwisetechnologies.com/api/webhooks/cal-com", active: true }`
  and the `cal-api-version: 2024-06-14` header from upstream
  `register-webhook.ts`. Record the returned webhook id somewhere durable
  (env or a Neon row) — that's your `context.store` replacement.
- `onDisable` → the matching manual `DELETE` when you retire it. Nobody
  runs it for you; if you forget, the vendor keeps posting to a dead or
  repurposed route.
- `context.webhookUrl` → your fixed production route URL. There is no
  per-flow URL; one route per vendor, dispatch on event type inside.
- `APP_WEBHOOK` triggers (Slack-style: one app-level endpoint, listeners
  registered via `context.app.createListeners`) → still one route, but
  registration happens in the vendor's app console (event subscriptions,
  request URL) rather than an API call, and you must handle the vendor's
  URL-verification handshake in the route. The upstream `run` filtering
  logic (e.g. Slack `new-message` ignoring bots/channel types) ports
  directly into your handler as plain conditionals.
- `sampleData` → your test payload (section 5). Keep a trimmed copy as a
  fixture next to the handler test. Note upstream sample data sometimes
  contains realistic-looking tokens/URLs — scrub before committing.
- `props` on the trigger (filters like `ignoreBots`) → constants or env
  in your handler. There is no per-flow configuration UI.

### (b) Polling triggers → scheduled check with a cursor

If upstream polls (a `run` that lists recent items and dedupes via
`context.store`), the Marc equivalent is a scheduled check riding the
existing MarcSocket alarm tick (`src/cloudflare/marc-socket.ts`) or a
cron-style job, which:

1. Calls the vendor list endpoint (the same client function an action
   would use),
2. Compares against a **last-seen cursor stored in Neon** (timestamp or
   id — your `context.store` replacement),
3. Acts only on new items, then advances the cursor.

Cost caution: every poll that touches Neon keeps the database awake.
Neon Free quota exhaustion from minute-level ticking is what took admin
down in December 2026, so poll as rarely as the use case allows, batch
the cursor read/write into the tick that already runs, and prefer a
webhook (pattern a) whenever the vendor offers one. If the vendor only
polls and the data isn't time-sensitive, a daily check is usually enough.

### What does not port

- The flow engine itself: multi-step flows, branching, retries with
  backoff, run history. A trigger here produces one Stackwise outcome
  (approval/message/row), not a workflow.
- `context.store` and `context.files` as framework services (Neon/R2
  replacements are manual, above).
- Handshake/renewal automation: vendors that require periodic webhook
  re-registration, subscription renewal, or challenge-response beyond a
  simple URL verification need that logic written and scheduled by hand,
  or the integration silently stops. Check the upstream trigger for
  `onEnable` renewal/`handshake` code before committing to a port.
- Per-flow trigger configuration and test-run UI. Configuration is env +
  constants; testing is section 5.

## 5. Testing a ported piece

Same loop as the integration guide, with port-specific checks. Worked
commands use the section 3 example.

### 1. Unit test with mocked fetch

Reference: `src/lib/ops/marc-pieces/community/remote-tools/remote-tools.test.ts`
(mocked `fetch`, stubbed env, validation and failure cases). For a ported
action, test the runner with a fake context and a mocked vendor response
shaped like the real envelope — copy the shape from upstream
`output-schemas.ts`/sample data, scrubbed:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";

import { calComBookingsAction } from "@/lib/ops/marc-pieces/community/cal-com/actions/bookings";

const ctx = {
  intent: { type: "calcom_bookings" } as const,
  text: "cal.com bookings",
  pendingQuestion: null,
  approvalVia: "admin" as const,
  arguments: { status: "upcoming", limit: 5 },
};

describe("calcom_bookings", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("formats bookings as operator text and sends auth + version headers", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "test-key");
    const fetchMock = vi.fn(async () =>
      Response.json({
        status: "success",
        data: [
          {
            id: 1,
            uid: "abc",
            title: "Discovery call",
            status: "ACCEPTED",
            start: "2027-01-06T10:00:00Z",
            end: "2027-01-06T10:30:00Z",
            attendees: [{ name: "Jane", email: "jane@example.com" }],
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const reply = await calComBookingsAction.run(ctx);
    expect(reply.text).toContain("Discovery call");
    expect(reply.text).toContain("Jane");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("status=upcoming");
    expect(url).toContain("limit=5");
    expect(init.headers).toMatchObject({
      Authorization: "Bearer test-key",
      "cal-api-version": "2026-05-01",
    });
  });

  it("relays vendor failure as text instead of throwing", async () => {
    vi.stubEnv("CAL_COM_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: { message: "rate limited" } }, { status: 429 }),
      ),
    );
    const reply = await calComBookingsAction.run(ctx);
    expect(reply.text).toMatch(/failed/i);
  });
});
```

Asserting the outgoing URL/headers matters for ports: it catches the
classic mistakes (wrong API-version header, prop name not mapped to the
API's query name, auth header format) without touching the real vendor.

### 2. Registry tests

```bash
npx vitest run src/lib/ops/marc-pieces src/lib/ops/marc-tool-registry.test.ts src/lib/ops/marc-tool-invoke.test.ts
```

These enforce group membership, runner presence, and one action per
intent. A port that isn't registered correctly fails here first.

### 3. Local invoke harness

With a server running (`npm run dev`) and the vendor key in its env:

```bash
node scripts/marc-invoke.mjs --list   # calcom_bookings appears, gate reads, parameters listed
node scripts/marc-invoke.mjs calcom_bookings '{"status":"upcoming","limit":5}'
node scripts/marc-invoke.mjs calcom_bookings '{"status":"bogus"}'        # enum validation error, vendor untouched
node scripts/marc-invoke.mjs calcom_bookings '{"attendee_email":"nope"}' # email validation error
```

Then the failure modes:

- **Missing env:** restart the server without `CAL_COM_API_KEY` and
  invoke again — expect the preflight message naming the missing key,
  not a crash or stack trace.
- **Chat syntax:** in the admin Marc drawer,
  `tool:calcom_bookings {"status":"upcoming"}` and the NL phrase you
  wired ("upcoming bookings") both route to the action, and existing
  phrases ("check cal.com", "next slots") still route to theirs.

### 4. Trigger test (webhook pattern)

Use upstream `sampleData` as the payload, scrubbed, saved as a fixture
file. Against local dev:

```bash
curl -s -X POST http://127.0.0.1:3000/api/webhooks/cal-com \
  -H 'Content-Type: application/json' \
  --data @booking-created.sample.json
# expect 200 {"received":true} and the approval/message/row created once

# same payload again — dedupe: still 200, no second approval/row
curl -s -X POST http://127.0.0.1:3000/api/webhooks/cal-com \
  -H 'Content-Type: application/json' \
  --data @booking-created.sample.json
```

And the signature cases, where the vendor signs: valid signature
accepted; tampered body or missing signature header → 401 and nothing
recorded. If the vendor doesn't sign, test that a payload naming a
non-existent resource id is rejected by your re-fetch check. Finally,
test an unknown event type: 200, ignored, no side effects.

### 5. Pre-deploy checklist

```text
[ ] Attribution comment on copied/adapted code; nothing from packages/ee
[ ] No @activepieces/* imports anywhere in the port
[ ] Unit tests: success formatting, vendor failure, outgoing URL/headers
[ ] Registry tests pass (group, runner, intent uniqueness)
[ ] --list shows the action with correct gate + parameters
[ ] Harness invoke with valid args returns expected text (real vendor, local)
[ ] Invalid args fail validation before any vendor call
[ ] Missing env → preflight message, no crash
[ ] Gate checked: reads changes nothing; does is internal; asks approves first
[ ] NL phrase routes correctly and doesn't shadow existing intents
[ ] Webhook (if any): sample payload, duplicate payload, bad signature,
    unknown event type all behave; registration done manually post-deploy
    and webhook id recorded
[ ] Secrets in Worker env only; none in code, parameters, or reply text
[ ] node scripts/check-no-secrets.mjs passes
```

## 6. Common pitfalls

- **Importing the framework.** `@activepieces/pieces-framework`,
  `@activepieces/pieces-common`, `@activepieces/core-piece-types` are
  workspace packages of the upstream monorepo. They must not be imported
  into Stackwise — not as dependencies, not copied wholesale. If your
  port still references `httpClient`, `Property`, or `PieceAuth`, the
  translation isn't finished.
- **Dependency weight.** Read the piece's `package.json` before copying
  anything. Cal.com's only deps are the workspace packages (easy port);
  other pieces pull vendor SDKs or large utility trees. Every dependency
  you add ships in the Worker bundle and counts against its size/CPU
  limits. Prefer the vendor's plain HTTP API with `fetch`; if an SDK is
  unavoidable, check its size and Workers compatibility first.
- **Node-only APIs.** Upstream pieces run in Node. Anything using `fs`,
  `child_process`, native modules, or Node `crypto` APIs without a Web
  Crypto equivalent will break on Cloudflare Workers. Grep the action and
  its `common/` helpers for `node:` imports before porting; `Buffer` is
  available in Workers with `nodejs_compat` but prefer `btoa`/`atob` and
  `TextEncoder` where simple.
- **Secrets in props.** Upstream sometimes accepts tokens as action
  props. In Marc, parameters travel through chat and logs — secrets go
  in env only (auth mapping, section 2).
- **Pagination cursors.** Upstream list actions often return
  `nextCursor`/`hasMore` for flow loops. Marc text has no loop: cap with
  `limit`, say "showing first N" when truncated, and only add a `cursor`
  parameter if an operator genuinely pages. Don't silently return page
  one as if it were everything.
- **Rate limits.** Upstream error mapping usually names the 429 case —
  keep that wording. Marc may call a tool repeatedly in a conversation;
  don't add retry loops that hammer a rate-limited vendor. Return the
  rate-limit text and let the operator decide.
- **API version headers.** Some vendors (Cal.com) version per endpoint.
  Copy the version string from upstream `common/client.ts` for the exact
  endpoint you port; using another endpoint's version is a silent
  behaviour change.
- **Dynamic dropdowns hiding a second port.** A `Property.Dropdown`
  whose options come from a list endpoint means the action depends on
  ids the operator can't guess. Port the list action first (usually a
  small `READ`) so ids are discoverable from Marc.
- **OAuth pieces that look portable.** The actions may be simple HTTP,
  but if auth is `PieceAuth.OAuth2` with no static-token alternative,
  the port stalls at credentials. Decide the auth story (section 2)
  before writing any action code.
- **Copying the whole piece "for later".** Unused actions still need
  registration, groups, and tests, and unreviewed write actions are a
  liability. Port the one action you need; upstream will still be there
  for the next one.
