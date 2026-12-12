#!/usr/bin/env node
/**
 * Remove sample agreements/invoices from seed-agreement-demos.mjs.
 *
 *   npm run demos:remove
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

function loadEnvFile(filename) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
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

loadEnvFile(".env.local");
loadEnvFile(".env");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set (.env.local).");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

const payments = await sql`
  DELETE FROM payment_links
  WHERE slug ILIKE 'demo-%'
  RETURNING slug
`;
const contracts = await sql`
  DELETE FROM contract_engagements
  WHERE slug ILIKE 'demo-%'
  RETURNING slug
`;

console.log(
  JSON.stringify(
    {
      removedPaymentLinks: payments.length,
      removedAgreements: contracts.length,
      paymentSlugs: payments.map((r) => r.slug),
      agreementSlugs: contracts.map((r) => r.slug),
    },
    null,
    2,
  ),
);