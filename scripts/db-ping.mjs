#!/usr/bin/env node
/**
 * Quick Neon connectivity check (same env loading as migrate.mjs).
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { neon } from "@neondatabase/serverless";

function loadEnvFile(filename, { override = false } = {}) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (override || !process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env.prod");
loadEnvFile(".env");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (.env.local or .env.prod).");
  process.exit(1);
}

let host = "(unknown)";
try {
  host = new URL(url).hostname;
} catch {
  /* ignore */
}

try {
  const sql = neon(url);
  const rows = await sql`SELECT 1 AS ok`;
  const ok = rows?.[0]?.ok;
  console.log(`OK: Neon reachable (${host}), SELECT 1 => ${ok}`);
} catch (error) {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`FAIL: ${msg}`);
  console.error(`Host: ${host}`);
  console.error("Check VPN/firewall, Neon dashboard (project awake), and DATABASE_URL.");
  process.exit(1);
}