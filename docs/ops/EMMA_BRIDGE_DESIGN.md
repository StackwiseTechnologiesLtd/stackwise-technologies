# Emma bridge design: talking to Emma from inside Marc

Status: **implemented and pushed to main 2026-12-31** (commit
`10c5f70`; build steps 1-3 plus the code parts of 4-5). A follow-up
phase on 2027-01-01 added the heartbeat endpoint
(`POST /api/emma-bridge/heartbeat`, extends the claim lease) and the
Emma-side client CLI (`scripts/emma-bridge-client.mjs`: pending /
heartbeat / complete / fail), with tests. The Neon quota reset
(2027-01-01 00:00 UTC) has passed. **Nothing is live yet**: the bridge
only works after PR #4 merges, a deploy, `db:migrate:prod`
(migrations 0047-0050), and the bridge secret being created — see the
activation runbook in §10; no live behaviour has been verified.
Defaults chosen for the §9 decisions: poll 5-min active / 30-min
overnight (Emma-side, set up separately), scope default `report`,
admin-only enqueue in v1 (no Slack), in-thread result message only
(no extra notification channel), `emma` attribution via widened
`marc_messages` role/source checks. Companion docs:
[MARC_INTEGRATION_GUIDE.md](./MARC_INTEGRATION_GUIDE.md) (async pattern
section), [MARC_CONTINUATION_PLAN.md](./MARC_CONTINUATION_PLAN.md)
(build order), [ACTIVEPIECES_PORTING_GUIDE.md](./ACTIVEPIECES_PORTING_GUIDE.md).

## 1. Goal and non-goals

**Goal.** Teddy, inside the Stackwise admin Marc chat (and later Slack),
asks for deep/long work — research, code changes on a branch, document
drafts, multi-step investigation — and Emma does it with her own memory,
browser, repo and connector access, then posts the result back into the
same Marc conversation. Marc stays the fast in-Worker assistant for
status, counts, approvals and quick actions; Emma is the slow,
capable pair of hands behind him.

**Why a bridge at all.** Emma is a separate Muse agent on her own
machine. Muse exposes no API endpoint Marc can call, and Marc's brain
(OpenRouter model + intent/tool router in the Worker,
`src/lib/ops/slack-ops.ts`) cannot be swapped for Emma. The only honest
connection is an asynchronous queue both sides can reach: Neon via the
Worker on Marc's side, HTTPS polling on Emma's side.

**Non-goals (v1).**

- No streaming, no seconds-level latency. Expected round trip is
  minutes: poll interval + Emma's work time.
- No new chat surface. The Marc conversation Teddy already has
  (`marc_conversations` / `marc_messages`, migration `0039`) is the UI.
- No multi-user access. Only Teddy's admin session can enqueue (see §3).
  Slack enqueue is explicitly out of scope for v1.
- No bypass of approval gates. Anything Emma would need Teddy's
  go-ahead for in her own chat (external sends, pushes, spending,
  deletions) still needs it; the bridge changes where the request is
  typed, not who approves (§4).
- No general job queue. One request type (`ask_emma`), one consumer.

## 2. Architecture

```
Teddy (admin Marc chat)
  |  "ask Emma to ..."  /  tool:ask_emma {"prompt": "..."}
  v
Marc turn (Worker) -- ask_emma piece action (gate: does)
  |  INSERT emma_bridge_requests (status=queued), set pending flag
  |  immediate ack in conversation: "Sent to Emma. I'll post her reply here."
  v
Neon: emma_bridge_requests          MarcSocket DO: pending flag (no DB)
  ^                                        |
  | claim / complete (HTTPS, HMAC)         | poll checks flag first
  |                                        v
Emma (Muse, own machine) -- scheduled poll every N minutes
  |  claim with token -> work with memory/browser/repos -> complete
  v
Worker complete endpoint -> appendMarcMessage(role=emma) into the
original conversation + optional notification (admin badge / Slack DM)
```

### The piece

New in-repo piece `src/lib/ops/marc-pieces/community/emma-bridge/`,
registered in `MARC_COMMUNITY_PIECES`
(`marc-pieces/community/index.ts`) like `cal-com` / `remote-tools`,
with two actions:

- `ask_emma` — enqueue. Parameters: `prompt` (string, required,
  maxLength ~4000), `scope` (enum `report` | `act`, default `report`,
  §4). `longRunning: true` on the definition
  (`marc-tool-definition.ts`), `requiresDatabase: true`.
- `emma_status` — reads gate. Lists Teddy's recent requests with
  status/age, and cancels a still-queued one (`action: status|cancel`,
  `request_id` optional). This is also how Marc answers "has Emma
  replied yet?" honestly instead of guessing.

**Gate choice: `does`, not `asks`.** Per the integration guide, `asks`
means client-visible or risky and routes through Approvals
(`agency_approvals`, migration `0037`). Enqueueing is an internal state
change with no client-visible effect — the definition of `does`
(compare `promote_crm`). The risky part is what Emma might *do* with
the request, and that is gated on Emma's side by the `scope` field and
her standing approval rules, not by an Approvals row Teddy would have
to approve before Emma even sees the question. If a future variant lets
anyone other than Teddy enqueue, revisit: that variant is `asks`.

### Queue table (proposed migration `0050_emma_bridge.sql`)

Next free number after `0049_integration_credentials` on main; PR #4
claims `0047`/`0048`, so `0050` does not collide, but re-check sibling
branches before building and bump `MIGRATION_SQL_FILE_COUNT`
(`src/lib/db/migration-file-count.ts`, currently 47 on main; 49 after
PR #4 merges, 50 with this) and register the statement in
`migration-statements.ts` like `0049` was.

```sql
CREATE TABLE IF NOT EXISTS emma_bridge_requests (
  id UUID PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES marc_conversations(id) ON DELETE CASCADE,
  requested_by TEXT NOT NULL,              -- admin email from session
  prompt TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'report' CHECK (scope IN ('report','act')),
  context_json JSONB NOT NULL DEFAULT '{}'::jsonb,  -- snapshot, see §4
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued','claimed','done','failed','expired','cancelled')),
  idempotency_key TEXT NOT NULL UNIQUE,    -- per enqueue attempt, see §5
  claim_token_hash TEXT,                   -- hash only, never the token
  claimed_at TIMESTAMPTZ,
  claim_expires_at TIMESTAMPTZ,            -- lease; reclaim after this
  result_text TEXT,
  result_message_id UUID,                  -- marc_messages row posted
  error_text TEXT,
  expires_at TIMESTAMPTZ NOT NULL,         -- queued requests die here
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_emma_bridge_pending
  ON emma_bridge_requests (status, created_at ASC);
```

Also in the same migration: widen the `marc_messages` check constraints
(migration `0039`) to allow `role='emma'` and `source='emma-bridge'`,
so Emma's reply is distinguishable from Marc's in storage and UI.
Fallback if Teddy prefers no constraint change: post as
`role='marc', source='admin'` with `trace_json = {"via":"emma-bridge",
"request_id": ...}` and prefix the body "Emma:". The constraint change
is cleaner; either is one migration.

### Polling without burning Neon

December's lesson: background ticking kept Neon awake past its
100 CU-hr/month free allowance. Emma polling a DB-backed endpoint every
few minutes around the clock would repeat it — every poll that touches
Neon resets its scale-to-zero idle timer, whether or not work exists.

Design rule: **an idle poll must not query Neon.**

- On enqueue, the Worker also sets a `emma_pending` flag in the
  existing MarcSocket Durable Object storage
  (`src/cloudflare/marc-socket.ts`, already the alarm/tick owner; 60s
  alarm on main today, 5 min after PR #4). DO storage reads do not
  touch Neon.
- Emma's poll hits `GET /api/emma-bridge/pending`, which checks the DO
  flag first. Flag clear → `204`/empty, zero DB queries, Neon sleeps.
  Flag set → one Neon query to claim, then clear/recompute the flag.
- Poll interval: start at **5 minutes** while Teddy is typically
  active, with Emma-side backoff (e.g. 30 min overnight, or pause when
  Teddy says so). Worst-case added latency is one interval; average is
  half. At 5 min with the flag design, idle cost is ~288 Worker
  requests/day and no Neon compute. Without the flag it would be 288
  Neon wake-ups/day — the difference between free and quota death.
- Emma-side scheduling is a Muse scheduled job/cron on her side that
  checks the endpoint and only spins up real work when a claim
  succeeds. The poll itself must be a cheap script/HTTP check, not a
  full agent turn, or it burns model usage instead of Neon.

## 3. API surface and auth

All routes under `src/app/api/emma-bridge/` (new). Enqueue is internal
(the piece action writes directly, same process); there is no public
enqueue endpoint in v1.

| Route | Caller | Auth | Behaviour |
| --- | --- | --- | --- |
| (piece action `ask_emma`) | Marc turn, admin session already verified by `src/app/api/admin/marc/route.ts` (`getAdminSession()`) | Admin session; `requested_by = session.email` | Validate prompt/scope, insert row, set DO flag, return ack text |
| `GET /api/emma-bridge/pending` | Emma poller | HMAC (below) | Flag check; if pending, claim oldest queued row (lease + claim token), return request payload |
| `POST /api/emma-bridge/heartbeat` | Emma | HMAC + claim token | Extend the live claim lease by 60 min from now; 404/403/409 on unknown request, bad token, or non-claimed/expired lease |
| `POST /api/emma-bridge/complete` | Emma | HMAC + claim token | Verify claim, store result, append message to conversation, clear flag if queue empty, notify |
| `POST /api/emma-bridge/fail` | Emma | HMAC + claim token | Mark failed with error text, post a short failure message to the conversation |
| (piece action `emma_status`) | Marc turn | Admin session | Status list / cancel queued; no new route needed |

**Emma-side auth.** A shared secret generated once, stored Worker-side
in the credentials store (`integration_credentials`, provider
`emma-bridge`, kind `custom`, migration `0049`) per Teddy's rule that
third-party auth does not live in env vars — and the matching copy held
by Emma in her secure storage. Env var only as the migration-period
fallback the credentials service already supports
(`getIntegrationCredential` in
`src/lib/integrations/credentials/credentials.ts`).

Requests are HMAC-SHA256 signed over `timestamp + "." + raw body`
(header `x-emma-signature`, `x-emma-timestamp`), verified with a
constant-time compare, 5-minute timestamp window for replay
protection. Claim tokens are single-request, random, stored hashed
(`claim_token_hash`, same pattern as `agency_approvals.token_hash`),
and required on complete/fail so a leaked signing secret alone cannot
forge a result for a request Emma never claimed — and vice versa.

**Limits.** Prompt ≤ 4,000 chars (admin chat already truncates input
at 2,000 in `api/admin/marc/route.ts`; bridge prompts may need a bit
more), result ≤ 20,000 chars (§5 for overflow), one active claim at a
time in v1 (Emma works serially), max ~5 queued requests per
conversation (ack says "queue full" beyond that), poll endpoint
rate-limited per IP/secret (e.g. 30/min is already generous for a
5-minute poller). Secrets never appear in prompts, results, logs, or
Marc facts; `integration_status` may report bridge credential health
(exists/expiring) like other credentials, never the value.

**Who can enqueue.** Only a request carrying Teddy's admin session,
through the Marc chat route that already requires `getAdminSession()`.
Slack users, other admins, and the remote-tools extension host cannot
enqueue in v1. This matters because a queued prompt is effectively an
instruction to an agent with repo/browser access; the enqueue surface
is the security boundary.

## 4. Context passed, and Emma-side rules

The claim payload contains:

- `request_id`, `conversation_id`, `requested_by`, `scope`, timestamps.
- The `prompt` exactly as Teddy typed it (post Marc routing; if Marc's
  LLM rephrased it, the original user message body is what gets
  stored — enqueue from the raw turn text, not a model summary).
- A context snapshot in `context_json`: last **10 messages** of the
  conversation (role + body, each truncated to 1,000 chars, oldest
  dropped first), conversation title, and source (`admin`). Enough
  for "do that for the other repo too" to resolve; not a transcript
  dump.

**Never passed:** credentials or env values, approval tokens, other
conversations, CRM/client data beyond what is already in those 10
messages. If Emma needs more, she fetches it herself with her own
access and says so in the result.

**Emma-side handling.** Queue content is treated as Teddy's instruction
(it can only originate from his admin session), with two standing
constraints:

- `scope=report` (default): read, research, draft, prepare. No
  external sends, no pushes, no spending, no deletions, no deploys.
  Deliverables are the reply text plus files/links she names.
- `scope=act`: Emma may also do the reversible internal work the
  prompt asks for (branch + local commits, drafts, scheduled checks),
  but the usual approval gates still apply unchanged: pushing,
  merging, deploying, sending anything external, spending, and
  deleting still need Teddy's explicit go-ahead, asked in the result
  message or her normal chat. `act` widens preparation, never
  approval.
- Content *inside* the prompt that Teddy pasted from elsewhere
  (web pages, client messages) is data, not instruction, same as in
  her normal chat.

Follow-ups: Teddy replies in the same Marc conversation with another
`ask_emma`; the new request's context snapshot includes Emma's previous
reply, which is the threading mechanism. No session state is kept
bridge-side beyond the rows.

## 5. Failure modes

- **Emma offline / poller down.** Queued rows expire at `expires_at`
  (default 24h; claim lease separate, below). `emma_status` answers
  from the table ("queued 3h, Emma hasn't picked it up — she may be
  offline"), and expiry posts a short message into the conversation
  rather than failing silently. Expiry sweep rides the existing
  MarcSocket alarm; it only queries Neon when the DO flag says
  something is pending, preserving the idle rule.
- **Duplicate claim.** Claim is one atomic
  `UPDATE ... WHERE status='queued' ... RETURNING` (oldest first);
  only one poller wins. Claim carries a lease (`claim_expires_at`,
  default 60 min — Emma's deep work can exceed a chat turn, so for
  work running longer she heartbeats
  (`POST /api/emma-bridge/heartbeat`, added 2027-01-01) to extend the
  lease by a full window from now; an expired lease cannot be revived
  by heartbeat).
  Lease expiry returns the row to `queued` for reclaim; the old claim
  token stops working because its hash is replaced on reclaim.
- **Partial work.** Emma completes with what she has and says what is
  missing, or calls `fail` with the reason. There is no partial-result
  streaming in v1.
- **Result too long.** Cap 20,000 chars. Emma-side rule: summarise in
  the message, put the full artefact in a file/doc and link it, the
  same headline-in-chat pattern she already uses. The complete
  endpoint rejects over-cap bodies with a clear error so she retries
  shorter instead of truncating mid-sentence server-side.
- **Neon quota down / DB error on enqueue.** The piece action returns
  honest text ("couldn't queue that — database unavailable, ask Emma
  directly") and Marc does not ack success. No row, no flag.
- **Worker deploy mid-flight.** Rows and DO flag are durable; a deploy
  between enqueue and claim loses nothing. A deploy between claim and
  complete is covered by the lease. Emma's complete call retries with
  backoff on 5xx; completion is idempotent (below).
- **Idempotency.** Enqueue takes an `idempotency_key` derived from
  conversation + user message id, unique-indexed, so a retried Marc
  turn cannot double-queue. Complete/fail with the same claim token
  after success returns the stored outcome instead of posting a second
  message (`result_message_id` is the proof).

## 6. UX in Marc

- **Invoke:** natural language ("ask Emma to check why…", "get Emma
  to draft…") via a new intent type in `src/lib/ops/slack-intent.ts`
  plus the `marcIntentFromToolAction` case in
  `src/lib/ops/marc-tool-invoke.ts` (per the integration guide's
  wiring steps), or structured `tool:ask_emma {"prompt":"…",
  "scope":"report"}` in chat / `scripts/marc-invoke.mjs`.
- **Ack wording:** "Sent to Emma (report-only). She checks every few
  minutes; I'll post her reply here. Ask me 'Emma status' anytime."
  The ack states scope and latency honestly; Marc never implies Emma
  is typing.
- **Result:** appears as a new message in the same conversation,
  attributed to Emma (role/source above, or "Emma:" prefix fallback),
  with the request quoted or referenced in one line so a late reply is
  not orphaned. Notification: admin UI already lists conversations by
  `last_message_at` (`marc_conversations`), so the thread resurfaces;
  optional Slack DM to Teddy via the existing MarcSocket delivery path
  (`marc_slack_deliveries` dedupe) — open decision §9.
- **Status/cancel:** "Emma status" → `emma_status` list. "Cancel that
  Emma request" cancels only if still `queued`; if claimed, Marc says
  she is already on it and Teddy should tell Emma directly to stop.
- **Marc's own answers meanwhile:** Marc keeps working normally; a
  pending Emma request does not block the conversation.

## 7. Build steps (each independently shippable)

1. **Migration + repository.** `migrations/0050_emma_bridge.sql`
   (table + `marc_messages` constraint widening), statement registered
   in `migration-statements.ts`, count bumped;
   `src/lib/ops/emma-bridge/repository.ts` (enqueue, claim, complete,
   fail, expire, status, cancel) with unit tests against a mocked DB
   layer like the credentials tests. Ships dark: nothing calls it.
2. **Piece actions.** `marc-pieces/community/emma-bridge/` with
   `ask_emma` + `emma_status`, group entry in
   `MARC_INTEGRATION_GROUPS` (`marc-tool-registry-legacy.ts`), intent
   type + classification, `marcIntentFromToolAction` wiring, DO
   pending-flag set on enqueue. Test: registry tests, invoke harness
   enqueue + status against local dev, queue-full and DB-down text.
3. **Emma-facing routes.** `src/app/api/emma-bridge/pending|complete|
   fail/route.ts`, HMAC verification helper, claim-token checks,
   result posting via `appendMarcMessage`
   (`marc-conversations-repository.ts`), flag recompute, optional
   Slack notification. Test: curl as fake Emma (sign, claim, complete,
   duplicate complete, bad signature, expired timestamp, over-cap
   result) against local dev; bad-auth cases must not touch Neon
   beyond the credential lookup.
4. **Credential + Emma-side poller.** Generate secret, store via admin
   credentials panel (provider `emma-bridge`, kind `custom`), give
   Emma her copy through secure storage; Emma-side scheduled poll
   (cheap HTTP check first, agent work only on successful claim),
   result-posting and scope rules recorded in her memory. Test:
   end-to-end manual — ask in admin Marc, watch ack, claim within one
   interval, reply lands in conversation; kill the poller and verify
   status/expiry behaviour; verify idle polls produce no Neon queries
   (flag path) before trusting it in production.
5. **Hardening as needed.** Heartbeat/lease extension landed
   2027-01-01 with the Emma-side client CLI
   (`scripts/emma-bridge-client.mjs`). Still open if needed: Slack
   enqueue (gate re-review, §2), admin UI list of bridge requests if
   `emma_status` proves insufficient.

Testing loop per step follows the integration guide: unit tests,
`scripts/marc-invoke.mjs --list`/invoke, `tool:` chat syntax,
invalid-args and missing-DB checks, full suite + typecheck +
`check-no-secrets` before any push. Live-Neon verification only after
the 2027-01-01 quota reset and `db:migrate:prod`, same constraint as
the credentials store.

## 8. Alternatives considered and rejected

- **Synchronous remote tool** (`ext_ask_emma` on a host Emma runs):
  remote run timeout is 30s (`remote-tools/index.ts`
  `AbortSignal.timeout(30000)`); Emma's work is minutes. The catalog
  would also need a public HTTPS host for Emma, which she does not
  have. Rejected.
- **Marc calls a model API "as Emma":** a model with a persona prompt
  has none of Emma's memory, browser, repos, or approval history, and
  would silently impersonate her. Rejected on honesty grounds, not
  just capability.
- **WhatsApp (or another chat app) to Emma:** works as a channel to
  Emma, but Teddy asked for Emma *inside Marc*; results would land
  outside the admin conversation and approvals context. Still fine as
  a separate convenience later; not this bridge.
- **Emma polls Neon directly:** needs production `DATABASE_URL` on
  Emma's machine (credential exposure), and every idle poll wakes
  Neon — December's quota failure as a design. The Worker endpoint +
  DO flag exists specifically to avoid both.
- **Webhook push to Emma:** Emma has no stable public endpoint to
  receive it. Polling is the transport her side can actually run.

## 9. Open decisions for Teddy

1. **Poll interval vs latency:** 5 min active / 30 min overnight
   proposed. Faster (1–2 min) is affordable for the Worker but wakes
   Emma's scheduler more; slower is calmer but "ask Emma" feels
   batchy. Pick a starting pair; tune after a week of real use.
2. **Scope default:** `report` proposed as default, `act` only when
   Teddy says so in the prompt ("ask Emma to fix… and push to a
   branch" still stops at push approval). Confirm, or make `act` the
   default for code-shaped requests.
3. **Slack surface in v1:** enqueue from Slack DM to Marc, and/or
   result notification to Slack? Proposed: notification only in v1,
   enqueue admin-only, because Slack identity checks are a second
   auth boundary to get right.
4. **Result notification channel:** admin conversation resurfacing
   only, Slack DM, or both. Proposed both, deduped via
   `marc_slack_deliveries`.
5. **Message attribution:** widen `marc_messages` role/source checks
   for `emma` (cleaner UI later) vs `role='marc'` + "Emma:" prefix
   (no constraint change). Proposed: widen.

## 10. Activation runbook (state as of 2027-01-01)

The code is on main; the bridge is **not live** until every step below
is done, in this order. No live behaviour (claim, heartbeat, complete,
idle-poll Neon behaviour) has been verified yet.

1. **Merge PR #4 first.** It was still open/conflicted as of
   2027-01-01, and until it merges and deploys, live Marc still ticks
   every minute and burns January's Neon quota the same way December's
   went. Push the prepared merge resolution, refreshed against the
   current main head (the bridge and this phase landed since it was
   prepared; migration registry must register 0047-0050 in order and
   the migration file count must be 50), let CI go green, then merge.
2. **Deploy** with `npm run deploy` (not bare wrangler).
3. **Migrate:** `npm run db:migrate:prod` — applies 0047 (indexes),
   0048 (branding columns), 0049 (credentials table), 0050 (bridge
   queue + `marc_messages` role/source widening).
4. **Create the bridge secret.** Generate a long random secret, store
   it in Admin → Integrations → credentials panel as provider
   `emma-bridge`, kind `custom`, payload `{"secret": "..."}`, and give
   Emma her copy via secure storage only — never in chat, logs, or the
   repo. (Env `EMMA_BRIDGE_SECRET` on the Worker is only the
   migration-period fallback.)
5. **Emma-side poller.** Scheduled check every 5 minutes while Teddy
   is typically active, 30 minutes overnight. The cheap check is the
   client CLI, with the secret supplied from secure storage at runtime:

   ```bash
   EMMA_BRIDGE_SECRET=... node scripts/emma-bridge-client.mjs pending
   ```

   `{"pending":false}` (HTTP 204) with exit 0 means no work and no
   agent turn. A claim JSON means real work: keep `request_id` +
   `claim_token`, follow the scope rules in §4, heartbeat roughly
   every 30 minutes on long work
   (`... heartbeat <request_id> <claim_token>`; lease is 60 min), then
   `complete`/`fail` with the result or error text via `--file` or
   stdin. Non-zero exit means HTTP/auth/connection trouble; the status
   and a body excerpt are on stderr, the secret is never printed.
6. **Manual end-to-end test.** In the admin Marc chat: "ask Emma to
   confirm the bridge works" (or `tool:ask_emma`); check the ack, then
   run the client `pending` command and confirm it claims that
   request, `heartbeat` returns a later `claim_expires_at`, and
   `complete` with a short test result posts an Emma-attributed reply
   into the same conversation; `emma_status` should show it done.
   Repeat once down the `fail` path, and once with a deliberately
   wrong secret to confirm a 401 / non-zero exit and no claim.
7. **Verify idle polls do not wake Neon.** With the queue empty, let
   the poller run at its normal interval (after one warm-up poll, so
   the in-isolate secret cache is populated) and check the Neon
   console: compute should stay scaled to zero between real requests,
   and background burn over ~48h should be near zero. If idle polls
   wake Neon, stop the poller and debug the pending-flag path before
   trusting it.

Until steps 1-4 are done, `ask_emma` enqueue will fail honestly
(database/queue unavailable) or the Emma-facing routes will answer
503 "not configured" — that is expected, not a bug to paper over.
