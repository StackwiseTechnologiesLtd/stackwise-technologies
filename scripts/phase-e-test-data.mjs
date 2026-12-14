#!/usr/bin/env node
/**
 * Seed / remove Phase E manual-test payment link (sent, backdated for aging + reminders).
 *
 *   node scripts/phase-e-test-data.mjs seed [.env.local]
 *   node scripts/phase-e-test-data.mjs cleanup [.env.local]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

const TAG = "[PHASE_E_TEST]";
const REMINDER_MIN_DAYS = Number.parseInt(process.env.AGENCY_INVOICE_REMINDER_MIN_DAYS ?? "7", 10);
const SENT_DAYS_AGO = Math.max(REMINDER_MIN_DAYS + 3, 10);

function loadEnvFile(filename) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

const envFile = process.argv[3] ?? ".env.local";
loadEnvFile(envFile);

const mode = process.argv[2];
if (mode !== "seed" && mode !== "cleanup") {
  console.error("Usage: node scripts/phase-e-test-data.mjs seed|cleanup [.env]");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const sql = neon(url);

async function cleanup() {
  await sql`
    DELETE FROM payment_link_reminder_deliveries
    WHERE payment_link_id IN (
      SELECT id FROM payment_links WHERE invoice_number LIKE ${`${TAG}%`}
    )
  `;
  await sql`
    DELETE FROM payment_audit_logs
    WHERE payment_link_id IN (
      SELECT id FROM payment_links WHERE invoice_number LIKE ${`${TAG}%`}
    )
  `;
  await sql`DELETE FROM payment_links WHERE invoice_number LIKE ${`${TAG}%`}`;
  console.log("Cleaned Phase E test rows.");
}

async function seed() {
  await cleanup();
  const now = new Date();
  const sentAt = new Date(now.getTime() - SENT_DAYS_AGO * 86_400_000).toISOString();
  const createdAt = sentAt;
  const linkId = crypto.randomUUID();
  const slug = `pet${crypto.randomBytes(5).toString("hex")}`;
  const invoice = `${TAG}-${slug}`;

  await sql`
    INSERT INTO payment_links (
      id, slug, customer_name, customer_email, currency, amount_usd, amount_local,
      exchange_rate, status, line_items, invoice_number, sent_at, kpay_is_test,
      created_at, updated_at
    ) VALUES (
      ${linkId}::uuid,
      ${slug},
      ${`${TAG} Payer`},
      'phase-e-test@example.invalid',
      'USD',
      250,
      250,
      1,
      'SENT',
      ${JSON.stringify([{ description: "Phase E reminder demo", amount: 250 }])}::jsonb,
      ${invoice},
      ${sentAt}::timestamptz,
      true,
      ${createdAt}::timestamptz,
      ${now.toISOString()}::timestamptz
    )
  `;

  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  console.log(
    JSON.stringify(
      {
        paymentLinkId: linkId,
        slug,
        invoiceNumber: invoice,
        sentAt,
        sentDaysAgo: SENT_DAYS_AGO,
        payUrl: `${site}/pay/${slug}`,
        note: "Test link (kpay_is_test). Set AGENCY_INVOICE_REMINDER_INCLUDE_TEST=1 for E.T2 dry/live.",
      },
      null,
      2,
    ),
  );
}

if (mode === "cleanup") await cleanup();
else await seed();