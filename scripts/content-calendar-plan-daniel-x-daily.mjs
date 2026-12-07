#!/usr/bin/env node
/**
 * Seed one Daniel X post per day (scripts + trending notes).
 *   npm run content-calendar:plan-daniel-x
 *   CONTENT_CALENDAR_PLAN_DRY=1 npm run content-calendar:plan-daniel-x
 */
import { randomUUID } from "node:crypto";
import process from "node:process";
import { neon } from "@neondatabase/serverless";
import { loadEnvLocal } from "./lib/load-env-local.mjs";
import { buildXScript, danielXDailyTemplates } from "./lib/daniel-x-daily-posts.mjs";
import { xDailyThemes } from "./lib/x-daily-themes.mjs";

loadEnvLocal();

const PLAN_PREFIX = "[daniel-x]";
const ACCENT = "#000000";
const CHANNEL = "x";
const STATUS = "scheduled";
const POST_TIME = process.env.CONTENT_CALENDAR_DANIEL_X_TIME ?? "09:30";
const DAY_COUNT = Number(process.env.CONTENT_CALENDAR_DANIEL_X_DAYS ?? "28");

function isoDay(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDaysDate(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

function upcomingDays(count) {
  const start = process.env.CONTENT_CALENDAR_DANIEL_X_START ?? isoDay(new Date());
  const cursor = new Date(
    ...start.split("-").map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))),
  );
  const out = [];
  while (out.length < count) {
    out.push(isoDay(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

async function fetchTrendingNotes(sql) {
  try {
    const rows = await sql`
      SELECT s.body_text, s.author_handle, l.composite_score, s.source_url
      FROM growth_leads l
      INNER JOIN growth_signals s ON s.id = l.signal_id
      WHERE l.platform = 'x'
        AND COALESCE(s.posted_at, s.ingested_at) >= NOW() - INTERVAL '4 days'
      ORDER BY l.composite_score DESC
      LIMIT 3
    `;
    if (!rows.length) return "Trending: run `npm run growth:harvest -- x` for live angles.";
    return rows
      .map((r, i) => {
        const who = r.author_handle ? `@${r.author_handle}` : "X";
        const preview = String(r.body_text).replace(/\s+/g, " ").trim().slice(0, 120);
        return `${i + 1}. ${who} (fit ${r.composite_score}): ${preview}${r.source_url ? `\n   ${r.source_url}` : ""}`;
      })
      .join("\n");
  } catch {
    return "Trending: harvest DB unavailable — themes from x-daily-themes.mjs only.";
  }
}

async function main() {
  const days = upcomingDays(DAY_COUNT);
  const trendingBlock = process.env.DATABASE_URL
    ? await fetchTrendingNotes(neon(process.env.DATABASE_URL))
    : "Trending: set DATABASE_URL to attach harvest signals to notes.";

  const posts = days.map((scheduledOn, i) => {
    const theme = xDailyThemes[i % xDailyThemes.length];
    const template = danielXDailyTemplates[i % danielXDailyTemplates.length];
    const script = `${buildXScript(template, theme)}\n\n${template.cta}`;
    const tags = theme.tags.map((t) => `#${t.replace(/[^a-z0-9]/gi, "")}`).join(" ");
    const notes = [
      `Theme: ${theme.hook}`,
      `Tags: ${tags}`,
      "",
      "Trending / harvest (refresh via plan script):",
      trendingBlock,
    ].join("\n");
    return {
      title: `${PLAN_PREFIX} ${template.slug}`,
      scheduledOn,
      time: POST_TIME,
      channel: CHANNEL,
      status: STATUS,
      script,
      notes,
      accent: ACCENT,
    };
  });

  if (process.env.CONTENT_CALENDAR_PLAN_DRY === "1") {
    console.log(`Dry run — would insert ${posts.length} ${PLAN_PREFIX} post(s)\n`);
    for (const p of posts.slice(0, 5)) {
      console.log(`  ${p.scheduledOn} ${p.time}  ${p.title}`);
    }
    console.log(`  … ${posts.length - 5} more`);
    return;
  }

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required");
    process.exit(1);
  }

  const sql = neon(process.env.DATABASE_URL);
  await sql`DELETE FROM content_calendar_posts WHERE title LIKE ${`${PLAN_PREFIX}%`}`;

  let inserted = 0;
  for (const p of posts) {
    const id = randomUUID();
    await sql`
      INSERT INTO content_calendar_posts (
        id, title, scheduled_on, scheduled_time, channel, status,
        script, notes, accent, created_at, updated_at
      ) VALUES (
        ${id}::uuid,
        ${p.title},
        ${p.scheduledOn}::date,
        ${p.time},
        ${p.channel},
        ${p.status},
        ${p.script},
        ${p.notes},
        ${p.accent},
        NOW(),
        NOW()
      )
    `;
    inserted += 1;
  }

  console.log(
    `Seeded ${inserted} Daniel X post(s) (${days[0]} → ${days[days.length - 1]}). Prefix: ${PLAN_PREFIX}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});