# Marc integrations: continuation plan

Handover state as of 2026-12-30, so this can be pulled and continued
manually. Companion docs: [MARC_INTEGRATION_GUIDE.md](./MARC_INTEGRATION_GUIDE.md)
(how to build/test integrations), [ACTIVEPIECES_PORTING_GUIDE.md](./ACTIVEPIECES_PORTING_GUIDE.md)
(porting pieces/actions/triggers from Activepieces).

## What is on main now

- Extension (remote) tools fixed: validated arguments, runtime catalog
  resolution, structured invoke + `tool:ext_*` chat routing.
- Integration guide, Activepieces porting guide, `scripts/marc-invoke.mjs`
  local test harness.
- Encrypted credentials store: migration `0049_integration_credentials`,
  service in `src/lib/integrations/credentials/`, admin API + panel in
  the integrations hub, Cal.com as first consumer (store-first, env
  fallback), credential health lines in Marc `integration_status`.
  Third-party auth goes in this table, not env vars; session cookies are
  stored with expiry and user agent. See the credentials section of the
  integration guide for the contract.

## Pull and run locally

```bash
git pull origin main
npm install
npm run dev
```

Checks that should pass before changing anything:

```bash
npm test            # full suite
npm run typecheck   # 21 pre-existing errors on main until PR #4 merges
node scripts/check-no-secrets.mjs
ADMIN_SESSION_SECRET=... node scripts/marc-invoke.mjs --list
ADMIN_SESSION_SECRET=... node scripts/marc-invoke.mjs integration_status '{}'
```

The invoke harness against a real dev server still needs its first live
run (it was verified against a stub). `--list` returning the catalog is
the pass mark.

## Deploy order (Neon quota resets 2027-01-01 00:00 UTC)

1. Merge PR #4 (`fix/worker-cpu-admin`: CPU/Neon-sleep optimisation,
   branding R2/link assets, avatar DB guard, typecheck fixes,
   migrations `0047` + `0048`). Reconcile overlaps with main: Marc files
   and the migration file count (both sides bumped it; final count must
   include 0047, 0048, 0049).
2. Deploy with `npm run deploy` (not bare wrangler), ideally before/at
   the reset so the R2 incremental cache populates.
3. After reset: `npm run db:migrate:prod` (0047 indexes, 0048 branding
   columns, 0049 credentials table).
4. Neon console: compute cap ~0.25-0.5 CU, scale-to-zero on,
   `DATABASE_URL` on the `-pooler` endpoint.
5. Verify admin Overview + Settings load; check Neon usage after ~48h
   for near-zero background burn.
6. Branding: run "Import repo assets to R2" for Opsis and Aetheri in
   the brand editor, upload/link the 5 missing Opsis profile PNGs,
   verify both portals (images, exports, fonts, downloads), then delete
   `public/branding/aetheri` + `public/branding/opsis`, fix the Opsis
   shell-CSS font path, redeploy, purge Cloudflare cache for replaced
   same-name assets.
7. Credentials: add the Cal.com key via Admin -> Integrations ->
   credentials panel, confirm `integration_status` in Marc shows it,
   then remove `CAL_COM_API_KEY` from Worker env once the stored key is
   proven. Repeat per vendor as pieces migrate.

## Next build steps, in order

1. **Emma bridge** (design done 2026-12-31, not implemented):
   [EMMA_BRIDGE_DESIGN.md](./EMMA_BRIDGE_DESIGN.md) — async `ask_emma`
   piece (gate `does`, scope `report`|`act`), `emma_bridge_requests`
   queue (proposed migration `0050`), MarcSocket DO pending flag so
   idle polls never wake Neon, HMAC-signed claim/complete routes,
   secret in the credentials store (provider `emma-bridge`), result
   posted back into the Marc conversation. Build steps and open
   decisions (poll interval, scope default, Slack surface,
   notification channel, message attribution) are in the design doc;
   Teddy to decide those before implementation.
2. **Port first Activepieces action for real**: Cal.com
   `list_bookings` -> `calcom_bookings` per the porting guide worked
   example, credential from the store, tested with the invoke harness.
3. **Credentials store follow-ups**: OAuth refresh execution per
   provider, test-connection action in the panel, migrate
   `growth_platform_credentials` and Instagram tokens onto the store,
   move Slack/LinkedIn/Instagram pieces off env keys.
4. **Trigger conversions as needed**: webhook triggers -> route under
   `src/app/api/webhooks/<vendor>/` (Paystack pattern: raw body,
   signature verify, dedupe, Marc handoff); polling triggers ->
   scheduled check with Neon cursor, watching Neon CU-hours.

## Known limits / do not assume

- Remote extension-tool gate is catalogued but not approval-enforced.
- No OAuth connection store/consent flow yet; OAuth credentials can be
  stored, refresh is manual until step 3 above.
- Marc has no trigger runtime, store, or file outputs (porting guide
  section 4).
- Live DB behaviour of the credentials store is unverified until the
  Neon reset; env fallback covers the gap.
- `main` typecheck has 21 pre-existing test-file errors until PR #4
  (which fixes them) merges.
