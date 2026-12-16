# Content calendar

Admin route: `/admin/content-calendar` (Agency sidebar + Overview shortcut).

## Team access (editors)

Managed centrally at **`/admin/members`** (Agency sidebar). Enable **Content calendar** (and/or Instagram) on invite — table `content_calendar_operator_grants` (`npm run db:migrate`).

Editors sign in at `/admin/login` with the whitelisted email (OTP), then use the calendar (view, edit, create, uploads). They cannot open billing, CRM, or other admin areas unless they are owners (`ADMIN_EMAILS`).

## Data

- **Posts** — `content_calendar_posts` (title, `scheduled_on`, optional time, channel, status, script, notes, accent).
- **Status** — `Prepared` (backlog), `In progress` (on the grid — validated / producing), `On calendar` (committed publish date), `Published`. The month grid loads **In progress + On calendar + Published**; toggle **Show prepared** or use **`/admin/content-calendar/backlog`** → **Start work** / **Commit to calendar**.
- **Media** — `content_calendar_assets` with R2 keys in production; `dev_data` BYTEA when the Worker R2 binding is absent (`next dev`).

Migration: `migrations/0031_content_calendar.sql` — run `npm run db:migrate`.

**December plan (scripts only, no attachments):** `npm run content-calendar:plan-december` — replaces posts titled `[dec-plan] …`. Rotating slots get **unique** titles/scripts per day (`scripts/lib/december-plan-variants.mjs`); celebrations stay fixed. **Re-run wipes** all `[dec-plan]` rows (including manual edits). Schedules from **today** through **31 Dec** (not December-only). Sets `created_at` on earlier “work” days so you can start creating now. Override year: `CONTENT_CALENDAR_PLAN_YEAR=2025`. Mix: **Looial** + **Stackwise** on Instagram, X, and TikTok (~2 posts/day, 3 every third day). Looial voice: [LOOIAL_CONTENT_BRIEF.md](./LOOIAL_CONTENT_BRIEF.md) (synced with [looial.com](https://looial.com)).

**Daniel personal LinkedIn** (`[daniel-li] …`, channel LinkedIn, Tue/Thu 10:00): `npm run content-calendar:plan-daniel-linkedin` — copy in `scripts/lib/daniel-linkedin-posts.mjs`; voice rules in [DANIEL_LINKEDIN_CONTENT_BRIEF.md](./DANIEL_LINKEDIN_CONTENT_BRIEF.md). Re-run replaces all `[daniel-li]` rows. Dry run: `npm run content-calendar:plan-daniel-linkedin:audit`.

**Daniel personal X (daily)** (`[daniel-x] …`, channel X, one slot/day): `npm run content-calendar:plan-daniel-x` — templates in `scripts/lib/daniel-x-daily-posts.mjs`, themes in `scripts/lib/x-daily-themes.mjs`. Notes include recent X harvest signals when `DATABASE_URL` is set. Re-run replaces all `[daniel-x]` rows. Dry run: `CONTENT_CALENDAR_PLAN_DRY=1 npm run content-calendar:plan-daniel-x`.

**Daily brief** — what to publish today, work-in-progress slots, upcoming schedule, **missed posts to recycle** (unpublished with `scheduled_on` in the past), and optional X harvest angles. It goes out by email and Slack once a day after 08:00 in `TIMEZONE` (the Worker cron wakes Marc, who sends it). Slack uses `OPS_SLACK_CHANNEL_ID` when set, otherwise a direct message to each `SUPER_ADMIN_USER_IDS` user. Settings: **`/admin/notifications`** (bell icon in the admin header) or link from the content calendar. DB: migrations `0035`–`0036` — run `npm run db:migrate` / `npm run db:migrate:prod` (the app also auto-creates `content_calendar_digest_prefs` on first visit when the DB user can DDL). Manual send: `node scripts/content-daily-digest.mjs .env.prod` (same bearer secret as agency alerts). Test resend: add `--force`. Falls back to `AGENCY_ALERT_EMAILS` / `ADMIN_EMAILS` until you open settings once.

**Missed slots** — **On calendar** / **In progress** posts past `scheduled_on` leave the grid and appear at the top of **`/admin/content-calendar/backlog`** (type **Missed**). Open the row to set a new date, then **Commit to calendar**, or **Return to prepared**. Bulk recycle still available via `POST /api/admin/content-calendar/recycle` and the daily digest when “Include missed posts to recycle” is on.

**Moment marketing baked in:** new-month welcome, Black Friday / Cyber Monday, Giving Tuesday, **Jamhuri Day**, **daily Christmas countdown** (13–24 Dec), Christmas Eve/Day, Boxing Day, New Year’s Eve. First slot(s) on those dates use celebration scripts instead of the rotating angle pool.

**Calendar chips:** **Creating** (solid border / inset on `created_at` day) vs **Due** (dotted border on `scheduled_on` when it differs). Same-day posts show as creating only. Legend in the month toolbar.

## R2 (no paid storage at low volume)

Cloudflare R2 includes a free tier (storage + modest operations). Bucket: `stackwise-content-calendar`. Worker binding: `CONTENT_CALENDAR_BUCKET` in `wrangler.jsonc`.

One-time:

```bash
npx wrangler r2 bucket create stackwise-content-calendar
```

**Production / `opennextjs-cloudflare preview`:** uploads use the Worker R2 binding.

**`next dev`:** same bucket via the S3-compatible API when these are in `.env.local` (create an R2 API token in Cloudflare dashboard):

- `CLOUDFLARE_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`

Optional: `CONTENT_CALENDAR_R2_BUCKET` (defaults to `stackwise-content-calendar`).

If neither binding nor S3 env is set, uploads fall back to Neon `dev_data` (fine for tiny local tests only).

Previews: `GET /api/admin/content-calendar/assets/[id]/file` (admin session).

## UI

Month/week grid inspired by [gr8r-studio calendar](https://github.com/gr8rstudio/gr8r-studio) (`src/views/calendar.js`). **Studio** matches the admin shell; **Scrapbook** adds a subtle accent wash, serif chips, and polaroid thumbnails (same dark admin palette).

**Overflow:** **+N more** on a busy day opens a scrapbook-style day modal — pick a post to open the sheet (edit/view) or add another with **+ New**.

Post sheet attachments (`StackwiseFilePicker`): dashed upload zone only opens the file dialog / accepts drops; **list rows** for PDF, non-image links, audio, video, and other files; **gallery strip** for uploaded images and **image URLs** (`.png`, `.jpg`, `.webp`, etc.) pasted as links. Calendar/scrapbook thumbnails use the same rules. Audio rows use in-row play, seekable waveform, and elapsed/total times (reference-style). Quick view is via filename (portal, download still available).

Demo data: `npm run content-calendar:seed` (prefix `[sample]`, safe to re-run).