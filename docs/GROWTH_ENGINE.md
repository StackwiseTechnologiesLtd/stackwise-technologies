# Growth engine (content + leads)

Admin UI under `/admin/growth` scores inbound social signals, drafts replies for human review, and stores **encrypted** LinkedIn / X session cookies for a **local connector** (no official posting APIs in phase 1).

**Integrations roadmap (Ponytail, in-repo CRM, Huginn, freehire):** [INTEGRATIONS_BUILD_PLAN.md](./INTEGRATIONS_BUILD_PLAN.md).

Discovery calls use [Cal.com](https://cal.com/stackwise-technologies/30min) via `bookingUrl()` in `src/lib/booking.ts` (guest `tshikombadaniel@gmail.com` always prefilled).

## Architecture: Cloudflare vs Playwright

| Layer | Where it runs | Role |
|--------|----------------|------|
| **Control plane** | Cloudflare Workers + Neon (this Next app) | Admin inbox, ICP scoring, encrypted session storage, health status APIs |
| **Data plane** | Your Mac or a small VPS | Playwright: headed login, human-paced read-only harvest, optional publish later |

**Playwright does not run on Cloudflare Workers.** Workers have no Chromium, no long-lived browser, and tight CPU/time limits. The pattern matches [cmnd-ai-api](https://github.com/cypruscodes/cmnd-ai-api) `cmndWebScraperBatchContainer`: stealth browser flags, human delays, and batch jobs on **AWS Batch** — not inside the API Lambda/Worker itself.

Session flow (similar to cmnd `testConnection` + `AppConnectionStatus`):

1. **Connect** — real browser login locally → cookies uploaded encrypted → `session_status = active`.
2. **Harvest** — connector pulls cookies, opens feed with jitter/delays → pushes signals → touches `last_sync_at`.
3. **Health** — connector reports `active` / `expired` / `challenge` to `/api/admin/growth/sessions/health`; admin UI shows reconnect when needed.

## Setup

1. Run migrations: `npm run db:migrate`
2. Sign in to admin as usual.
3. Optional Cal.com override:

```bash
NEXT_PUBLIC_CAL_COM_BOOKING_URL=https://cal.com/stackwise-technologies/30min
CAL_COM_API_KEY=cal_live_…   # optional — Marc slot reads; see docs/ops/CAL_COM.md
```

4. Connector secret (local machine + production Worker):

```bash
GROWTH_CONNECTOR_SECRET=your-long-random-secret-here
```

Uses the same encryption root as other app secrets (`KPAY_WEBHOOK_SECRET` / `KPAY_SECRET_KEY` via `getAppSecret()`).

5. **OpenRouter** (personalized reply drafts after harvest / capture):

```bash
OPENROUTER_API_KEY=sk-or-…
OPENROUTER_MODEL=openrouter/auto   # or a specific model from openrouter.ai/models
OPENROUTER_FALLBACK_MODEL=google/gemini-2.5-flash   # non-reasoning model when primary fails
GROWTH_OPENROUTER_MAX_TOKENS=1200
# Set to 1 only if your model requires reasoning (most growth drafts should leave this off)
GROWTH_OPENROUTER_REASONING=0
# Optional: only call the LLM when composite fit >= this (default 42)
GROWTH_MIN_DRAFT_SCORE=50
# Log prompts + OpenRouter completions in the dev server terminal (on by default in npm run dev)
GROWTH_AI_DEBUG=1
```

Harvest visits each lead’s public profile (when a profile URL is available) and stores a short **profile research** blurb on the lead. **Replies are not auto-generated on harvest** — open a lead in **Inbox**, expand it, and click **Generate reply** (OpenRouter + template fallback).

Real-data checklist: [GROWTH_REAL_DATA.md](./GROWTH_REAL_DATA.md).

**Do not commit API keys.** If a key was pasted into chat or committed, rotate it in the OpenRouter dashboard.

6. Playwright (local only):

```bash
npm install -D playwright
npx playwright install chromium
```

7. **Production connect (no terminal)** — enable [Browser Rendering](https://developers.cloudflare.com/browser-run/) on your Cloudflare account. This repo’s `wrangler.jsonc` includes a `browser` binding. After deploy, **Connect** in admin uses Cloudflare-hosted Chromium in the embedded panel.

   Optional fallback: deploy `deploy/growth-connect` to Fly/Render and set `GROWTH_CONNECT_VIEWER_BASE` on the Worker (admin proxies via `/api/admin/growth/connect/relay`).

8. **Local dev** — Connect runs inside `npm run dev` (in-process Playwright). One-time setup:

```bash
npx playwright install chromium
```

Optional: `npm run growth:connect-server` is a legacy standalone helper. `GROWTH_CONNECT_USE_HOSTED_LOCAL=1` tries Miniflare’s browser binding under `next dev` (usually broken).

## Daily workflow

1. **Connect** — Settings → **Connect** (or connect page). Production uses Cloudflare Browser Rendering; local dev opens Chromium on your machine.
2. **Harvest** — `/admin/growth` → **Harvest** (runs up to 4 ICP intent-phrase searches on X/LinkedIn, then scores and saves leads). Tune phrases in Settings → ICP JSON (`intentPhrases`). If LinkedIn search returns 0 posts, check the activity log for DOM counts; try `GROWTH_HARVEST_HEADED=1` in `.env.local` and reconnect LinkedIn.
3. **Jobs — personal search on X** — `/admin/growth/jobs` documents the flow. From your machine (Playwright + connected X session):

   ```bash
   npm run growth:x-hiring:run              # harvest → CRM → apply (ATS-first when a link exists)
   npm run growth:x-hiring:run -- --dry     # drafts only
   npm run growth:x-hiring:run -- --ats     # also open ATS links (prefill)
   ```

   When a posting includes an apply URL in the main tweet or in a thread reply (“link in the reply”, Ashby/Greenhouse/etc.), `growth:x-hiring:apply` resolves it (Playwright on the permalink), opens ATS with prefill, and posts a **short** X ack (e.g. “On your Ashby posting for …”) unless `GROWTH_X_ACK_AFTER_ATS=0`. Public interest replies are only used when there is no apply link; copy follows antislop rules (no buzzwords, no DM spam on aggregator accounts).

   Records land in `crm_job_applications` — **Overview** and **Jobs → Your applications** show post/apply links and response status. CRM saved view **X hiring** lists promoted opps (`/admin/crm?view=x_hiring`). LinkedIn parity: `growth:linkedin-hiring:run` (stub until next).

4. **Jobs — LinkedIn / freehire** — **Harvest LinkedIn jobs** uses the same Connect session to search **remote** LinkedIn Jobs from ICP `titleKeywords` (plus freehire ingest). Expand a job → **Generate apply note** → **Copy & open apply** → submit yourself on LinkedIn/ATS → **Mark submitted**. There is no unattended Easy Apply.
5. **Review** — **Inbox**: filter by **Source** (X / LinkedIn) and fit score, expand a lead, **Generate reply**, then approve / post / copy.
6. **Pipeline** — **Leads** / **CRM**: filter by score, update pipeline status.
7. **Tune scoring** — **Settings**: edit ICP JSON and connect platforms.

If the UI shows **Session expired** or **Login or verification needed**, run `growth-connect` again for that platform.

### Connect not working (troubleshooting)

| Symptom | Likely cause | Fix |
| -------- | ------------- | --- |
| “Could not start connect session” / handshake 500 | No 32+ char signing secret | Set `ADMIN_SESSION_SECRET`, `GROWTH_CONNECTOR_SECRET`, or `KPAY_WEBHOOK_SECRET` in `.env.local` |
| “Browser binding unavailable” / “Could not start the in-app browser” on **:3000** | `NEXT_PUBLIC_SITE_URL` is `http://localhost:3002` (Firecrawl) so health hit the wrong port | Fixed in code: connect uses your live tab origin; or run `PORT=3002 npm run dev`, or set `NEXT_PUBLIC_SITE_URL=http://localhost:3000` while testing connect |
| “Browser binding unavailable” on **localhost** with `next start` | Prod build on 127.0.0.1 used hosted mode | Use `npm run dev`, or embedded connect now auto-enables on localhost; retry Connect |
| “Playwright is not installed” | Missing Chromium | `npx playwright install chromium` |
| Login window opens but times out | LinkedIn checkpoint / no `li_at` cookie | Finish verification in the Chromium window; or CLI: `npm run growth:connect -- linkedin` |
| Works locally, fails on **stackwisetechnologies.com** | Worker Browser Rendering | Confirm `browser` binding deployed; or set `GROWTH_CONNECT_VIEWER_BASE` relay |

## SERP prospect discover (US / CA / EU)

Automates “deeper Google results + weak website” prospecting into Growth (`lead_source: serp_prospect`). Uses **Firecrawl search** (same stack as `growth:firecrawl:discover`), skips the top N hits (default 10 ≈ pages 1–2), scores each homepage for builder/thin/stale signals, scrapes contact email, ingests to **Growth → Inbox** (filter **SERP prospects**).

**Prerequisites:** Firecrawl up (`npm run integrations:firecrawl:up`) or Cloud API env; `DATABASE_URL` for ingest.

```bash
# Preview without writing leads
npm run growth:serp-prospect -- --region=us --dry-run

# US only, 4 keyword×city queries
npm run growth:serp-prospect -- --region=us --max-queries=4

# All regions (US + CA + EU rotation)
npm run growth:serp-prospect

# Custom query
npm run growth:serp-prospect -- -q="roofing company Columbus Ohio"
```

Tunables: `--skip-top=10` `--take=8` `--min-weak=36` `--fetch-limit=24`. Outreach drafts: filter inbox by **SERP prospects**, promote to CRM, run approvals flow ([AGENCY_OPERATING_MODEL.md](./ops/AGENCY_OPERATING_MODEL.md)). Comply with CAN-SPAM / CASL / GDPR before sending cold email.

## Local connector CLI

From the repo root, with `npm run dev` (or production `GROWTH_API_BASE`) running:

```bash
export GROWTH_CONNECTOR_SECRET='…'
export GROWTH_API_BASE='http://localhost:3000'   # optional

# Headed login → upload cookies → health ping
node scripts/growth-connect.mjs linkedin

# Human-paced read-only harvest → ingest
node scripts/growth-harvest.mjs linkedin
node scripts/growth-harvest.mjs x --dry-run

# Batch ingest from file
node scripts/growth-connector.mjs push examples/growth-signals.example.json
```

Shorthand npm scripts:

- `npm run growth:connect -- linkedin`
- `npm run growth:harvest -- linkedin`
- `npm run growth:push -- examples/growth-signals.example.json`
- `npm run growth:cookies:upload -- linkedin ./cookies.json`
- `npm run growth:cookies:pull -- linkedin -o ./session.json`

Env toggles:

- `GROWTH_IGNORE_BUSINESS_HOURS=1` — allow harvest outside 08:00–20:00
- `GROWTH_HEADLESS=1` — headless harvest (less human-like; use only on a trusted VPS)

### Posting replies (X)

Drafts in the admin inbox are **not** X.com draft-folder items — they are review queue entries in your database.

- **Post reply on X** (Inbox): uses your connected X session + Playwright locally (`npm run dev`) to open the source tweet and submit the reply. Tries the inline reply box, the Reply button, then `x.com/intent/tweet?in_reply_to=…` as fallback.
- Debug posting UI: `GROWTH_PUBLISH_HEADED=1` opens a visible Chromium window while posting.
- Replies must be **≤ 280 characters**.
- Optional auto-post after harvest/capture (no review):

```bash
GROWTH_AUTO_PUBLISH_X=1
```

Use with care — posts go live immediately when a tweet URL is present.

LinkedIn auto-post is not supported yet; use **Copy** and post manually. LinkedIn Jobs apply is the same model: assisted copy/open only.

## HTTP API

Auth: admin session cookie **or** `Authorization: Bearer $GROWTH_CONNECTOR_SECRET`

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/admin/growth/signals` | POST | Single signal ingest |
| `/api/admin/growth/connector/ingest` | POST | Batch `{ "signals": [ ... ] }` |
| `/api/admin/growth/credentials` | POST | Upload encrypted cookies |
| `/api/admin/growth/sessions` | GET | **Admin** — platform session status |
| `/api/admin/growth/sessions/health` | POST | **Connector** — report active/expired/challenge |
| `/api/admin/growth/connector/credentials?platform=` | GET | **Connector secret only** — decrypt for local automation |
| `/api/admin/growth/inbox` | GET | Drafts + leads (`?minScore=60`) |
| `/api/admin/growth/leads` | GET | Leads list (`?minScore=&maxScore=`) |

## Data model

- `growth_signals` — source post / comment
- `growth_leads` — person + scores + pipeline
- `growth_drafts` — reply/post text + approval state
- `growth_icp_settings` — scoring config
- `growth_platform_credentials` — encrypted cookies + `session_status`, `last_health_check_at`, `last_error`, `connected_account_label`

## Connector ops (Phase A)

Agency **Phase A.T6**: one harvest run per week minimum; sessions must show **active** in admin before relying on inbox.

| Who | What | When |
| --- | ---- | ---- |
| Operator with logged-in LinkedIn/X in browser | Export cookies → `npm run growth:cookies:upload` (or connect UI) | After login / when status flips `expired` or `challenge` |
| Same or dedicated Mac/VPS | `npm run growth:harvest` or `npm run growth:linkedin-hiring:run` | 2–3×/week for hiring pipeline; log blockers in Growth settings |
| On-call (you) | Check `/admin/growth/settings` session health | Before claiming “harvest is broken” |

**Secrets:** `GROWTH_CONNECTOR_SECRET` in Worker (via `npm run cf:secrets`); connector uses `growth-connector.mjs` against prod `NEXT_PUBLIC_SITE_URL`.

**Failure playbook:** `challenge` → re-login platform in browser, re-upload cookies. No signals 24h after harvest → verify connector secret, cookie expiry, and that harvest script exited 0 (not sandbox-only local DB).

See [ops/PHASE_A_MANUAL_CHECKLIST.md](./ops/PHASE_A_MANUAL_CHECKLIST.md) for Agency Phase A checklist.

## Roadmap

- Regenerate draft from inbox with fresh profile pull
- Publish worker on VPS: post only **approved** drafts, rate-limited
- systemd timer for `growth-harvest` on a dedicated connector VM
