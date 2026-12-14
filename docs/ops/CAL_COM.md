# Cal.com scheduling (Stackwise)

Discovery calls use **Cal.com**, which syncs with your **Google Calendar**. The public booking URL is wired in `src/lib/booking.ts` (`NEXT_PUBLIC_CAL_COM_BOOKING_URL`). Guest `tshikombadaniel@gmail.com` is always prefilled on links.

Marc and outreach use that link by default. With an API key, Marc can **list event types** and **read next slots** for drafting (Boardy-style scheduling hints).

## Environment

| Variable | Where | Purpose |
| -------- | ----- | ------- |
| `NEXT_PUBLIC_CAL_COM_BOOKING_URL` | Worker var / `.env` | Public event link (e.g. `https://cal.com/stackwise-technologies/30min`) |
| `CAL_COM_API_KEY` | **Secret** (`cf:secrets` / `.env.prod`) | Cal.com API v2 — Settings → Security → API keys (`cal_live_…`) |
| `CAL_COM_API_KEY_EXPIRES_AT` | Var (not secret) | `YYYY-MM-DD` — in `wrangler.jsonc` `vars`, `.env.local`, `.env.prod`; **not** uploaded via `cf:secrets` |
| `CAL_COM_EVENT_TYPE_ID` | Optional secret/var | Force slots by ID instead of slug + username from the public URL |
| `TIMEZONE` | Worker | Slot display (default `Africa/Nairobi`) |

Production: add `CAL_COM_API_KEY` to `.env.prod`, then `node scripts/sync-cloudflare-env.mjs .env.prod`. Never commit keys.

Set expiry beside the key (comment in `.env.local` is fine for you; the app reads the date variable):

```bash
CAL_COM_API_KEY_EXPIRES_AT=2027-12-14
```

Production: keep the same date in `wrangler.jsonc` → `vars.CAL_COM_API_KEY_EXPIRES_AT` (deployed with `npm run deploy:live`). Rotate key: update `CAL_COM_API_KEY` in `.env.prod` + `npm run cf:secrets`, bump expiry in all three places, redeploy.

After rotation: new `CAL_COM_API_KEY`, update expiry, re-run `sync-cloudflare-env.mjs`. Reminders show on **Overview → Due soon**, the morning brief, `cal.com status`, and agency alert email when within 30 days.

## Marc phrases

| Say | Action |
| --- | ------ |
| `cal.com status` | API health + event types (or link-only if no key) |
| `next slots` / `available slots` | Next openings from Cal.com |
| `check integrations` | Includes Cal.com line |

Creating bookings from Marc (auto-book after approval) is **not** shipped yet — operators still use the link or Cal.com UI.

## REST API (in-repo)

- Client: `src/lib/integrations/cal-com.ts`
- Uses [Cal.com API v2](https://cal.com/docs/api-reference/v2) with `cal-api-version` headers (`2026-06-12` event types, `2024-09-04` slots).

## MCP (Cursor / Claude Desktop — optional)

For **local** agents (Cursor, Claude Desktop), Cal.com hosts an MCP server with OAuth — useful when you want the IDE agent to schedule without wiring the Worker.

**Hosted URL:** `https://mcp.cal.com/mcp`

**Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "calcom": {
      "url": "https://mcp.cal.com/mcp"
    }
  }
}
```

**Self-hosted (API key):**

```json
{
  "mcpServers": {
    "calcom": {
      "command": "npx",
      "args": ["@calcom/cal-mcp@latest"],
      "env": {
        "CAL_API_KEY": "cal_live_xxxx"
      }
    }
  }
}
```

Create keys in Cal.com → Settings → Security. MCP is separate from **Marc on the Worker**, which uses `CAL_COM_API_KEY` + the REST client above.

Quickstart prompt (from Cal.com docs): read `https://cal.com/docs/agent-quickstart.md` and verify by listing event types.

## Related

- [GROWTH_ENGINE.md](../GROWTH_ENGINE.md) — outreach + booking link
- [MARC_BOARDY_INSPIRATION.md](./MARC_BOARDY_INSPIRATION.md) — scheduling roadmap
- [INTEGRATIONS_AND_MARC_TOOLS.md](./INTEGRATIONS_AND_MARC_TOOLS.md)