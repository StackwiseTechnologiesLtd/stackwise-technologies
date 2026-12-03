# Teddy Webdev — Firecrawl lead discovery

Find founders who need a **website**, **web developer**, or **MVP engineer**. Apply as Daniel Tshikomba with portfolio:

- Default: `https://teddy-webdev-github-io.vercel.app` (override with `GROWTH_PORTFOLIO_URL`)
- Canonical site: [teddy-webdev.click](https://www.teddy-webdev.click) — keep both aligned in Vercel redirects if possible

## Two Firecrawl setups

| Path | Use |
| ---- | --- |
| **[firecrawl-claude-plugin](https://github.com/firecrawl/firecrawl-claude-plugin)** | Claude Code: `/plugin marketplace add firecrawl/firecrawl-claude-plugin` → `/plugin install firecrawl@firecrawl` → `/mcp` connect account. Skills: `job-openings`, `lead-discovery`, web search/scrape. Good for ad-hoc research in chat. |
| **Stackwise (this repo)** | Stores leads in **Growth** (`lead_source: firecrawl`), drafts outreach, CRM promote. Uses **self-hosted** Firecrawl Docker **or** Firecrawl Cloud API. |

They do not share state. Prefer Stackwise when you want inbox + email drafts; use the Claude plugin for one-off sweeps and cited research.

### Self-hosted (Docker — default for Stackwise)

```bash
npm run integrations:firecrawl:clone
npm run integrations:firecrawl:up    # first build 15–30+ min (Playwright); waits on :3002 health
npm run integrations:firecrawl:status
```

Unpause **Docker Desktop** first if status shows “manually paused”.

**RAM:** allocate **≥ 6 GiB** to the Docker VM (Docker Desktop → Settings → Resources → Memory). On an 8 GiB Mac, **6144 MiB** is a practical max; the API worker stalls around **90%** VM memory if you stay at 4 GiB.

**`.env.local` (Stackwise app — use a different port than Firecrawl):**

```env
FIRECRAWL_API_BASE=http://localhost:3002
# FIRECRAWL_API_KEY not needed when USE_DB_AUTHENTICATION=false (default compose.env)

GROWTH_OUTREACH_BRAND=teddy-webdev
GROWTH_PORTFOLIO_URL=https://teddy-webdev-github-io.vercel.app
```

Run Next.js on **`:3005`** (or any port **≠ 3002**) while Firecrawl is up:

```bash
PORT=3005 npm run dev
```

Firecrawl **owns `3002`**; Huginn uses **`3001`**; other projects may use **`3000`**.

### Firecrawl Cloud (lighter, pairs with Claude plugin account)

In `.env.local`:

```env
FIRECRAWL_API_BASE=https://api.firecrawl.dev
FIRECRAWL_API_KEY=fc-…
```

Same vars work for `npm run growth:teddy-webdev:discover`.

## Discover + email outreach (companies)

Default **`GROWTH_TEDDY_DISCOVER_MODE=company`**: open-web Firecrawl search (not Reddit) for pages that may expose **contact emails**, MX-validated → `growth_leads` (`lead_source: firecrawl`).

```bash
# Company emails only (recommended)
npm run growth:teddy-webdev:discover -- --mode=company --limit=8

# Discover + Teddy-voice email drafts (exports + admin; no send unless GROWTH_OUTREACH_SEND=1)
npm run growth:teddy-webdev:outreach -- --dry-run

# Admin UI: /admin/growth/inbox · /admin/growth/outreach
```

Reddit (`--mode=reddit`) rarely yields public emails — use `GROWTH_FIRECRAWL_SAVE_REDDIT_POSTS=1` for manual reply URLs only.

## Job apply (hiring posts)

Same Teddy voice when `GROWTH_OUTREACH_BRAND=teddy-webdev`:

```bash
npm run growth:x-hiring:run -- --dry    # harvest X → CRM → apply drafts / ATS
npm run growth:linkedin-hiring:run      # LinkedIn jobs (needs Connect session)
```

## Discover leads (legacy Reddit batch)

```bash
npm run growth:teddy-webdev:discover -- --mode=reddit
```

Outreach voice for **you as contractor** (not Stackwise agency):

```env
GROWTH_OUTREACH_BRAND=teddy-webdev
GROWTH_PORTFOLIO_URL=https://teddy-webdev-github-io.vercel.app
GROWTH_OUTREACH_SEND=0    # keep 0 until you review drafts
OPENROUTER_API_KEY=…       # personalized email drafts
```

Then **Growth → Outreach** or inbox; drafts should cite portfolio URL once.

## Claude plugin — example prompts

After `/mcp` is connected:

- “Search for recent Reddit posts where someone needs a website or freelance developer; list URLs and what they asked for.”
- “Use job-openings skill: find ‘hiring web developer’ or ‘need wordpress developer’ posts from the last week.”
- “For each lead, draft a 3-sentence reply offering a portfolio review — portfolio `https://teddy-webdev-github-io.vercel.app`.”

## Apply channels (beyond email scrape)

| Channel | Stackwise tool |
| ------- | -------------- |
| LinkedIn hiring posts | `npm run growth:linkedin-hiring:run` |
| X hiring | `npm run growth:x-hiring:run` |
| Reddit / web (email) | `npm run growth:teddy-webdev:discover` |
| Job boards | Growth → Jobs (if ingested) |

## Legal / quality

- Reddit: reply in-thread when allowed; cold email only when a valid business email appeared in public context.
- Do not mention Firecrawl or “we scraped you” in outreach.
- `GROWTH_OUTREACH_SEND=0` until you approve copy in admin.