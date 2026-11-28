#!/usr/bin/env node
/**
 * Write offline copy of Daniel LinkedIn queue (scripts + schedule audit).
 *   npm run content-calendar:export-daniel-linkedin
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { danielLinkedInPosts } from "./lib/daniel-linkedin-posts.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(repoRoot, "exports");
const outMd = path.join(outDir, "daniel-linkedin-calendar.md");
const outCsv = path.join(outDir, "daniel-linkedin-calendar.csv");

const POST_TIME = process.env.CONTENT_CALENDAR_DANIEL_TIME ?? "10:00";
const SKIP_MMDD = new Set(
  (process.env.CONTENT_CALENDAR_DANIEL_SKIP ?? "12-24,12-25,12-31,01-01").split(",").map((s) => s.trim()),
);
const KICKOFF_SAT = process.env.CONTENT_CALENDAR_DANIEL_KICKOFF !== "0";

function isoDay(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDay(iso) {
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day);
}

function addDaysDate(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

function isSkippedDay(iso) {
  return SKIP_MMDD.has(iso.slice(5));
}

function upcomingPublishSlots(count) {
  const startIso = process.env.CONTENT_CALENDAR_DANIEL_START ?? isoDay(new Date());
  const slots = [];
  const cursor = parseIsoDay(startIso);
  let usedKickoff = false;
  const guardEnd = addDaysDate(cursor, 400);
  while (slots.length < count && cursor <= guardEnd) {
    const iso = isoDay(cursor);
    if (!isSkippedDay(iso)) {
      const dow = cursor.getDay();
      if (dow === 2 || dow === 4) slots.push(iso);
      else if (KICKOFF_SAT && !usedKickoff && dow === 6) {
        slots.push(iso);
        usedKickoff = true;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return slots;
}

function csvEscape(s) {
  const t = String(s).replace(/\r/g, "").replace(/"/g, '""');
  return `"${t}"`;
}

const scheduleDays = upcomingPublishSlots(danielLinkedInPosts.length);
const rows = danielLinkedInPosts.map((row, i) => ({
  scheduledOn: scheduleDays[i] ?? "",
  time: POST_TIME,
  title: `[daniel-li] ${row.slug}`,
  audience: row.audience,
  angle: row.angle,
  script: row.script.trim(),
  notes: row.notes,
}));

fs.mkdirSync(outDir, { recursive: true });

const md = [
  "# Daniel LinkedIn content calendar (export)",
  "",
  `Generated: ${new Date().toISOString()}`,
  "",
  "Voice: `docs/engineering/DANIEL_LINKEDIN_CONTENT_BRIEF.md`",
  "",
  "---",
  "",
  ...rows.flatMap((r, idx) => [
    `## ${idx + 1}. ${r.scheduledOn} ${r.time} — ${r.title}`,
    "",
    `**Audience:** ${r.audience}`,
    "",
    `**Angle:** ${r.angle}`,
    "",
    r.notes ? `**Notes:** ${r.notes}` : "**Notes:** —",
    "",
    "### Script",
    "",
    r.script,
    "",
    "---",
    "",
  ]),
].join("\n");

fs.writeFileSync(outMd, md, "utf8");

const csvHeader = "scheduled_on,time,title,audience,angle,notes,script\n";
const csvBody = rows
  .map(
    (r) =>
      [
        r.scheduledOn,
        r.time,
        r.title,
        r.audience,
        r.angle,
        r.notes,
        r.script,
      ]
        .map(csvEscape)
        .join(","),
  )
  .join("\n");
fs.writeFileSync(outCsv, csvHeader + csvBody + "\n", "utf8");

console.log(`Wrote ${outMd}`);
console.log(`Wrote ${outCsv}`);
console.log(`${rows.length} posts`);