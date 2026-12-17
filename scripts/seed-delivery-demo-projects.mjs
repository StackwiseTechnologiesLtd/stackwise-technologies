#!/usr/bin/env node
/**
 * Seeds two demo agency projects + milestones for delivery portal OTP testing.
 * Do not run against production operator databases.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createHash, randomBytes } from "node:crypto";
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
    const value = trimmed.slice(eq + 1).trim();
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

const FULL_ID = "22222222-2222-4222-8222-222222222201";
const LIFE_ID = "22222222-2222-4222-8222-222222222202";

function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString();
}

function daysFromNow(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString();
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

const projects = [
  {
    id: FULL_ID,
    title: "Acme Corp — B2B portal & design system",
    client_name: "Acme Corp",
    status: "active",
    assignee_email: "hello@stackwisetechnologies.com",
    created_at: daysAgo(42),
    updated_at: daysAgo(1),
    milestones: [
      ["Discovery workshop & success metrics", daysAgo(35), daysAgo(34), 0],
      ["Information architecture & Figma foundations", daysAgo(21), daysAgo(20), 1],
      ["Auth, roles, and admin shell", daysAgo(7), daysAgo(6), 2],
      ["Client dashboard MVP", daysFromNow(5), null, 3],
      ["Billing integration (KPay + receipts)", daysFromNow(18), null, 4],
      ["UAT & accessibility pass", daysFromNow(32), null, 5],
      ["Production launch & handover", daysFromNow(45), null, 6],
    ],
    inviteEmail: "client@acme.example",
  },
  {
    id: LIFE_ID,
    title: "Northwind Studio — marketing site relaunch",
    client_name: "Northwind Studio",
    status: "delivered",
    assignee_email: "hello@stackwisetechnologies.com",
    created_at: daysAgo(120),
    updated_at: daysAgo(14),
    milestones: [
      ["Kickoff & sitemap", daysAgo(112), daysAgo(111), 0],
      ["Visual design sign-off", daysAgo(95), daysAgo(94), 1],
      ["CMS & page templates", daysAgo(70), daysAgo(68), 2],
      ["Performance & SEO hardening", daysAgo(45), daysAgo(44), 3],
      ["UAT fixes", daysAgo(28), daysAgo(27), 4],
      ["Launch & 30-day hypercare", daysAgo(14), daysAgo(14), 5],
    ],
    inviteEmail: "amina@northwind.example",
  },
];

async function main() {
  for (const p of projects) {
    await sql`
      INSERT INTO agency_projects (
        id, title, client_name, status, assignee_email, created_at, updated_at
      ) VALUES (
        ${p.id}::uuid,
        ${p.title},
        ${p.client_name},
        ${p.status},
        ${p.assignee_email},
        ${p.created_at}::timestamptz,
        ${p.updated_at}::timestamptz
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        client_name = EXCLUDED.client_name,
        status = EXCLUDED.status,
        assignee_email = EXCLUDED.assignee_email,
        updated_at = EXCLUDED.updated_at
    `;

    await sql`DELETE FROM agency_project_milestones WHERE project_id = ${p.id}::uuid`;

    for (const [title, dueAt, completedAt, sortOrder] of p.milestones) {
      await sql`
        INSERT INTO agency_project_milestones (
          id, project_id, title, due_at, completed_at, sort_order, created_at, updated_at
        ) VALUES (
          gen_random_uuid(),
          ${p.id}::uuid,
          ${title},
          ${dueAt}::timestamptz,
          ${completedAt ?? null},
          ${sortOrder},
          ${p.created_at}::timestamptz,
          ${p.updated_at}::timestamptz
        )
      `;
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);
    const expiresAt = daysFromNow(90);

    await sql`
      INSERT INTO agency_delivery_portal_invites (
        id, project_id, email, token_hash, expires_at
      ) VALUES (
        gen_random_uuid(),
        ${p.id}::uuid,
        ${p.inviteEmail},
        ${tokenHash},
        ${expiresAt}::timestamptz
      )
      ON CONFLICT (project_id, email) DO UPDATE SET
        token_hash = EXCLUDED.token_hash,
        expires_at = EXCLUDED.expires_at,
        revoked_at = NULL,
        last_viewed_at = NULL,
        created_at = NOW()
    `;

    const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
      /\/$/,
      "",
    );
    console.log(`\n${p.title}`);
    console.log(`  Admin: ${origin}/admin/projects/${p.id}`);
    console.log(`  Invite email: ${p.inviteEmail}`);
    console.log(`  Portal: ${origin}/delivery/${rawToken}`);
    console.log(`  (OTP required — use Email invite from admin for code-in-link)`);
  }

  console.log(`\nSamples UI: ${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/admin/projects/samples`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});