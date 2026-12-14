# Autonomous operator — what runs without you

Marc + Worker handles day-to-day **drafting** and **pinging**. You only **approve** client-visible sends (email, agreements, follow-up bumps). This doc is the one-time vs never list.

## Runs automatically (production Worker)

| Job | When | What |
| --- | ---- | ---- |
| **Marc Socket** DO alarm | ~every 2 min | Slack connected; queue follow-up drafts; announce pending approvals |
| **Morning standup** | After 8:00 in `TIMEZONE` | Slack note with live numbers + `Now: …` pulse |
| **Operator brief** | After 8:00 in `TIMEZONE` | Full Marc company brief posted to ops Slack (same as *What should I work on today?*) |
| **Outreach drafts** | Once per day | 3–5 emails → Approvals, not sent |
| **Follow-up queue** | Due leads | Bumps → Approvals |
| **Content digest** | Daily | Calendar digest when configured |
| **Agency alert email** | Daily (after 8:00) | When `AGENCY_ALERT_EMAILS` set and attention items exist |

Cron trigger in `wrangler.jsonc` hits the Marc DO (`worker.ts` `scheduled`).

## You say yes (not autonomous)

- Outreach / agreement **sends** (`/admin/approvals` or Slack “approve”)
- **Pricing**, contract changes, new scope
- Live **Instagram** campaign changes (optional **6.1.T4**-style re-proof when copy/media changes)

Everything else Marc can **read** or **draft** first.

## CLI you can cron on a Mac (harvest / health)

```bash
npm run ops:autopilot          # prod checks + agency alerts email
npm run growth:harvest         # LinkedIn/X signals (needs connect cookies)
npm run ops:phase-a-preflight  # Neon health before IG manual
```

Suggested `crontab` on the machine that holds Growth cookies:

```cron
0 7,13,19 * * * cd /path/to/stackwise-technologies && npm run growth:harvest >> /tmp/growth-harvest.log 2>&1
30 8 * * * cd /path/to/stackwise-technologies && npm run ops:autopilot >> /tmp/ops-autopilot.log 2>&1
```

## One-time setup (then forget)

1. `.env.prod` + `npm run cf:secrets` + `npm run deploy:live`
2. Meta OAuth + webhook ([INSTAGRAM_PROD_URLS.md](../INSTAGRAM_PROD_URLS.md))
3. `npm run growth:connect` for LinkedIn and X
4. `SUPER_ADMIN_USER_IDS` Slack member IDs for Marc operators
5. `AGENCY_ALERT_EMAILS` for digest when queues spike
6. `npm run db:migrate` / `db:migrate:prod` — **46** SQL files (through **0046** assignees)
7. IG **6.x** signed off 2026-12-14; optional second IG user only for campaign regression tests

## Verify autonomy

```bash
npm run ops:phase-a-check -- --prod --lint
npm run ops:phase-a-preflight
```

Admin home shows **company pulse** (pending sends, triage, IG failures). Ask Marc: *What should I work on today?* · *Revenue status* / *open invoices* · *What needs triage?* · *How’s the agency journey?* (reach-out → agreement → delivery) · *Move Acme to booked* · *Mark Acme as won* · *Delivery status* · *Complete next milestone for Acme* · *Promote the top fit to CRM* · *Promote top 3 to CRM* · *What’s waiting?* · *How’s the pipeline?* · *Check integrations.*

CRM stage moves and project milestones update live data. **Client email and agreement sends** still require Approvals.

## Related

- [AGENCY_OPERATING_MODEL.md](./AGENCY_OPERATING_MODEL.md)
- [MARC_AI_COMPANY_SETUP.md](./MARC_AI_COMPANY_SETUP.md)
- [PHASE_A_MANUAL_CHECKLIST.md](./PHASE_A_MANUAL_CHECKLIST.md)