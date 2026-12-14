#!/usr/bin/env node
/**
 * Seed / remove Phase F manual-test rows (CRM + payment link for agency search).
 *
 *   node scripts/phase-f-test-data.mjs seed [.env.local]
 *   node scripts/phase-f-test-data.mjs cleanup [.env.local]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

const TAG = "[PHASE_F_TEST]";
const CUSTOMER = `${TAG} Orion Retail`;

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
  console.error("Usage: node scripts/phase-f-test-data.mjs seed|cleanup [.env]");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const sql = neon(url);
const SEARCH_TERM = "Orion Retail";

async function cleanup() {
  await sql`
    DELETE FROM crm_tasks WHERE opportunity_id IN (
      SELECT id FROM crm_opportunities WHERE name LIKE ${`${TAG}%`}
    )
  `;
  await sql`DELETE FROM crm_opportunities WHERE name LIKE ${`${TAG}%`}`;
  await sql`DELETE FROM crm_people WHERE full_name LIKE ${`${TAG}%`}`;
  await sql`DELETE FROM crm_companies WHERE name LIKE ${`${TAG}%`}`;
  await sql`
    DELETE FROM payment_audit_logs
    WHERE payment_link_id IN (
      SELECT id FROM payment_links WHERE invoice_number LIKE ${`${TAG}%`}
    )
  `;
  await sql`DELETE FROM payment_links WHERE invoice_number LIKE ${`${TAG}%`}`;
  console.log("Cleaned Phase F test rows.");
}

async function seed() {
  await cleanup();
  const now = new Date().toISOString();
  const companyId = crypto.randomUUID();
  const personId = crypto.randomUUID();
  const oppId = crypto.randomUUID();
  const linkId = crypto.randomUUID();
  const slug = `pft${crypto.randomBytes(4).toString("hex")}`;
  const invoice = `${TAG}-${slug}`;

  await sql`
    INSERT INTO crm_companies (id, name, created_at, updated_at)
    VALUES (${companyId}::uuid, ${CUSTOMER}, ${now}::timestamptz, ${now}::timestamptz)
  `;
  await sql`
    INSERT INTO crm_people (id, full_name, email, company_id, created_at, updated_at)
    VALUES (
      ${personId}::uuid,
      ${`${TAG} Pat Buyer`},
      'phase-f-test@example.invalid',
      ${companyId}::uuid,
      ${now}::timestamptz,
      ${now}::timestamptz
    )
  `;
  await sql`
    INSERT INTO crm_opportunities (
      id, name, stage, fit_score, lead_source, platform, person_id, company_id, created_at, updated_at
    ) VALUES (
      ${oppId}::uuid,
      ${`${TAG} Discovery deal`},
      'discovery',
      55,
      'manual',
      'linkedin',
      ${personId}::uuid,
      ${companyId}::uuid,
      ${now}::timestamptz,
      ${now}::timestamptz
    )
  `;
  await sql`
    INSERT INTO payment_links (
      id, slug, customer_name, customer_email, currency, amount_usd, amount_local,
      exchange_rate, status, line_items, invoice_number, kpay_is_test, created_at, updated_at
    ) VALUES (
      ${linkId}::uuid,
      ${slug},
      ${CUSTOMER},
      'phase-f-pay@example.invalid',
      'USD',
      99,
      99,
      1,
      'DRAFT',
      ${JSON.stringify([{ description: "Phase F search demo", amount: 99 }])}::jsonb,
      ${invoice},
      true,
      ${now}::timestamptz,
      ${now}::timestamptz
    )
  `;

  console.log(
    JSON.stringify(
      {
        searchQuery: SEARCH_TERM,
        opportunityId: oppId,
        paymentLinkId: linkId,
        expectedHits: [
          `/admin/crm/opportunities/${oppId}`,
          `/admin/payment-links/${linkId}`,
        ],
        marcPhrase: `search agency for ${SEARCH_TERM}`,
      },
      null,
      2,
    ),
  );
}

if (mode === "cleanup") await cleanup();
else await seed();