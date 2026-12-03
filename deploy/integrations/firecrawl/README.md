# Firecrawl (self-hosted) → Growth leads

Run [Firecrawl](https://github.com/firecrawl/firecrawl) **on your machine** (Docker). Stackwise talks to `http://localhost:3002` — no Firecrawl Cloud API required.

## Quick start

```bash
npm run integrations:firecrawl:clone   # vendor/firecrawl @ pinned tag
npm run integrations:firecrawl:up      # docker compose (Redis, Playwright, API)
npm run integrations:firecrawl:status

# Discover leads on Reddit (valid MX emails only; does not send mail)
npm run growth:reddit:discover

# Block SMTP outreach until you set GROWTH_OUTREACH_SEND=1 in .env.local
```

Then **Growth → Discover** or **Email outreach** — Firecrawl leads skip the minimum fit score for cold email drafts.

## Search reliability (self-hosted)

v2 search defaults to **DuckDuckGo**. Rapid queries often return **empty results** or log `Blocked by anti-bot measures`. Mitigations:

- Space batch discovers (`GROWTH_FIRECRAWL_SEARCH_PAUSE_MS=25000` default between queries)
- Use [Firecrawl Cloud](https://api.firecrawl.dev) for search: set `FIRECRAWL_API_BASE` + `FIRECRAWL_API_KEY` in `.env.local`
- Optional: run SearXNG and set `SEARXNG_ENDPOINT` in `vendor/firecrawl/.env` (see upstream Firecrawl docs)

Scrape (`/v2/scrape`) still works when search is blocked.

## Ports

| Service | URL |
| -------- | ----- |
| Firecrawl API | http://localhost:3002 |
| Health | http://localhost:3002/ (`GET /` → 200; legacy `/v0/health/readiness` on older tags) |

## Env (`.env.local`)

| Variable | Purpose |
| -------- | ------- |
| `FIRECRAWL_API_BASE` | Default `http://localhost:3002` (self-hosted). Cloud: `https://api.firecrawl.dev` |
| `FIRECRAWL_API_KEY` | Required for Cloud; optional for self-hosted if auth disabled |

**Teddy Webdev discovery:** `docs/growth/TEDDY_WEBDEV_FIRECRAWL.md` · `npm run growth:teddy-webdev:discover`

## Notes

- First `docker compose up --build` is heavy (Playwright, workers). Allow several minutes.
- Scraped contacts are stored as `lead_source: firecrawl` in Growth (not required in CRM).
- Verify emails before bulk send; scraped addresses can be stale or role inboxes.

See [docs/INTEGRATIONS_LOCAL.md](../../docs/INTEGRATIONS_LOCAL.md).
