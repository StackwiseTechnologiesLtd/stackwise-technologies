#!/usr/bin/env node
/**
 * Sync LinkedIn DMs + notifications into Neon (same path as Marc "sync linkedin inbox").
 *
 * Usage: npm run growth:linkedin-inbox
 *
 * Requires: DATABASE_URL, connected LinkedIn session (Growth → Connect).
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const runner = path.join(process.cwd(), "scripts/run-linkedin-inbox-sync.ts");
const env = {
  ...process.env,
  NODE_ENV: process.env.NODE_ENV ?? "development",
};
const r = spawnSync("npx", ["--yes", "tsx", runner], {
  stdio: "inherit",
  env,
  cwd: process.cwd(),
});
process.exit(r.status ?? 1);