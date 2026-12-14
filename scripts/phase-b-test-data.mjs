#!/usr/bin/env node
/**
 * Seed / remove Phase B manual-test CRM rows (tagged name prefix).
 *
 *   node scripts/phase-b-test-data.mjs seed [.env.local]
 *   node scripts/phase-b-test-data.mjs cleanup [.env.local]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

const TAG = "[PHASE_B_TEST]";
const OPP_HUGINN = `${TAG} Huginn High Fit Co`;
const OPP_MANUAL = `${TAG} Manual Outreach Lead`;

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
  console.error("Usage: node scripts/phase-b-test-data.mjs seed|cleanup [.env]");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const sql = neon(url);

async function cleanup() {
  const opps = await sql`
    SELECT id FROM crm_opportunities WHERE name LIKE ${`${TAG}%`}
  `;
  for (const row of opps) {
    await sql`DELETE FROM crm_tasks WHERE opportunity_id = ${row.id}::uuid`;
    await sql`DELETE FROM crm_activities WHERE opportunity_id = ${row.id}::uuid`;
  }
  await sql`DELETE FROM crm_opportunities WHERE name LIKE ${`${TAG}%`}`;
  const people = await sql`
    SELECT id FROM crm_people WHERE full_name LIKE ${`${TAG}%`}
  `;
  for (const row of people) {
    await sql`DELETE FROM crm_people WHERE id = ${row.id}::uuid`;
  }
  await sql`DELETE FROM crm_companies WHERE name LIKE ${`${TAG}%`}`;
  console.log("Cleaned Phase B test CRM rows.");
}

async function seed() {
  await cleanup();
  const now = new Date().toISOString();
  const companyId = crypto.randomUUID();
  const personHId = crypto.randomUUID();
  const personMId = crypto.randomUUID();
  const oppHId = crypto.randomUUID();
  const oppMId = crypto.randomUUID();
  const minFit = Number(process.env.CRM_AUTO_PIPELINE_MIN_SCORE ?? 45);
  const fitHigh = Math.max(minFit, 72);

  await sql`
    INSERT INTO crm_companies (id, name, created_at, updated_at)
    VALUES (${companyId}::uuid, ${`${TAG} Acme Sandbox`}, ${now}::timestamptz, ${now}::timestamptz)
  `;
  await sql`
    INSERT INTO crm_people (id, full_name, email, company_id, created_at, updated_at)
    VALUES
      (${personHId}::uuid, ${`${TAG} Pat Huginn`}, 'phase-b-huginn@example.invalid', ${companyId}::uuid, ${now}::timestamptz, ${now}::timestamptz),
      (${personMId}::uuid, ${`${TAG} Sam Manual`}, 'phase-b-manual@example.invalid', ${companyId}::uuid, ${now}::timestamptz, ${now}::timestamptz)
  `;
  await sql`
    INSERT INTO crm_opportunities (
      id, name, stage, fit_score, lead_source, platform, person_id, company_id, created_at, updated_at
    ) VALUES
      (
        ${oppHId}::uuid, ${OPP_HUGINN}, 'reviewed', ${fitHigh}, 'huginn', 'x',
        ${personHId}::uuid, ${companyId}::uuid, ${now}::timestamptz, ${now}::timestamptz
      ),
      (
        ${oppMId}::uuid, ${OPP_MANUAL}, 'outreach', ${fitHigh}, 'manual', 'linkedin',
        ${personMId}::uuid, ${companyId}::uuid, ${now}::timestamptz, ${now}::timestamptz
      )
  `;
  console.log(JSON.stringify({ oppHuginnId: oppHId, oppManualId: oppMId, fitHigh, minFit }, null, 2));
}

if (mode === "cleanup") await cleanup();
else await seed();