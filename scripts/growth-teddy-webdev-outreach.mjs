#!/usr/bin/env node
/**
 * Teddy Webdev: company email discover → personalized outreach drafts (optional send).
 *
 *   npm run growth:teddy-webdev:outreach -- --dry-run
 *   npm run growth:teddy-webdev:outreach -- --skip-discover --dry-run
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const runner = path.join(process.cwd(), "scripts/run-growth-teddy-webdev-outreach.ts");
const r = spawnSync("npx", ["--yes", "tsx", runner, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
  cwd: process.cwd(),
});
process.exit(r.status ?? 1);