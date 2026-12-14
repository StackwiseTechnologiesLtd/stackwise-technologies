#!/usr/bin/env node
/**
 * Seed / remove Phase C manual-test rows (CRM + optional project/milestone).
 *
 *   node scripts/phase-c-test-data.mjs seed [.env.local]
 *   node scripts/phase-c-test-data.mjs cleanup [.env.local]
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

const TAG = "[PHASE_C_TEST]";
const OPP_NAME = `${TAG} Won delivery demo`;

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
  console.error("Usage: node scripts/phase-c-test-data.mjs seed|cleanup [.env]");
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
    const projects = await sql`
      SELECT id FROM agency_projects WHERE crm_opportunity_id = ${row.id}::uuid
    `;
    for (const p of projects) {
      await sql`
        DELETE FROM agency_delivery_portal_invites WHERE project_id = ${p.id}::uuid
      `;
      await sql`
        DELETE FROM agency_project_milestones WHERE project_id = ${p.id}::uuid
      `;
      await sql`DELETE FROM agency_projects WHERE id = ${p.id}::uuid`;
    }
    await sql`DELETE FROM crm_tasks WHERE opportunity_id = ${row.id}::uuid`;
    await sql`DELETE FROM crm_activities WHERE opportunity_id = ${row.id}::uuid`;
  }
  await sql`DELETE FROM crm_opportunities WHERE name LIKE ${`${TAG}%`}`;
  await sql`DELETE FROM crm_people WHERE full_name LIKE ${`${TAG}%`}`;
  await sql`DELETE FROM crm_companies WHERE name LIKE ${`${TAG}%`}`;
  console.log("Cleaned Phase C test rows.");
}

async function seed() {
  await cleanup();
  const now = new Date().toISOString();
  const companyId = crypto.randomUUID();
  const personId = crypto.randomUUID();
  const oppId = crypto.randomUUID();
  const minFit = Number(process.env.CRM_AUTO_PIPELINE_MIN_SCORE ?? 45);
  const fitHigh = Math.max(minFit, 70);

  await sql`
    INSERT INTO crm_companies (id, name, created_at, updated_at)
    VALUES (${companyId}::uuid, ${`${TAG} Client Co`}, ${now}::timestamptz, ${now}::timestamptz)
  `;
  await sql`
    INSERT INTO crm_people (id, full_name, email, company_id, created_at, updated_at)
    VALUES (
      ${personId}::uuid,
      ${`${TAG} Alex Client`},
      'phase-c-test@example.invalid',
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
      ${OPP_NAME},
      'reviewed',
      ${fitHigh},
      'manual',
      'linkedin',
      ${personId}::uuid,
      ${companyId}::uuid,
      ${now}::timestamptz,
      ${now}::timestamptz
    )
  `;
  console.log(
    JSON.stringify(
      {
        opportunityId: oppId,
        opportunityName: OPP_NAME,
        note: "Mark stage Won in CRM to auto-create project (C.T1).",
      },
      null,
      2,
    ),
  );
}

if (mode === "cleanup") await cleanup();
else await seed();