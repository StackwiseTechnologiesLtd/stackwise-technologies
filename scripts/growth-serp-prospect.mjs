#!/usr/bin/env node
/**
 * Find US/CA/EU businesses on deeper SERP positions with weak sites → Growth inbox.
 *
 *   npm run growth:serp-prospect -- --region=us --dry-run
 *   npm run growth:serp-prospect -- --region=eu --max-queries=4
 *   npm run growth:serp-prospect -- -q="dental practice Manchester UK site:.co.uk"
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const runner = path.join(process.cwd(), "scripts/run-growth-serp-prospect.ts");
const r = spawnSync(
  "npx",
  ["tsx", runner, ...process.argv.slice(2)],
  { stdio: "inherit", cwd: process.cwd() },
);
process.exit(r.status ?? 1);