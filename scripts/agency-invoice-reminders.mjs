#!/usr/bin/env node
/**
 * Run client payment reminder emails for stale open invoices.
 *
 *   npm run agency:invoice-reminders          # requires AGENCY_REMINDER_CRON=1 in .env.prod
 *   npm run agency:invoice-reminders -- --dry # preview eligible without send
 *   npm run agency:invoice-reminders -- --force # run even if AGENCY_REMINDER_CRON unset
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const envFile = process.argv.find((a) => a.endsWith(".env") || a.endsWith(".env.prod")) ?? ".env.prod";
const envPath = path.join(process.cwd(), envFile);
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

const dry = process.argv.includes("--dry");
const force = process.argv.includes("--force");

function cronSecret() {
  const candidates = [
    process.env.AGENCY_ALERT_CRON_SECRET,
    process.env.INTEGRATIONS_INGEST_SECRET,
    process.env.GROWTH_CONNECTOR_SECRET,
  ];
  for (const s of candidates) {
    const t = s?.trim();
    if (t && t.length >= 32) return t;
  }
  console.error("Set AGENCY_ALERT_CRON_SECRET or INTEGRATIONS_INGEST_SECRET (32+ chars) in", envFile);
  process.exit(1);
}

const base =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
  "https://stackwisetechnologies.com";
const params = new URLSearchParams();
if (dry) params.set("dry", "1");
if (force) params.set("force", "1");
const url = `${base}/api/cron/invoice-reminders${params.size ? `?${params}` : ""}`;
const secret = cronSecret();

const res = await fetch(url, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${secret}`,
    "Content-Type": "application/json",
  },
});
const text = await res.text();
let body;
try {
  body = JSON.parse(text);
} catch {
  body = { raw: text };
}
if (!res.ok) {
  console.error("Invoice reminders failed:", res.status, body);
  process.exit(1);
}
console.log(JSON.stringify(body, null, 2));