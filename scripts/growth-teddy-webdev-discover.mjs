#!/usr/bin/env node
/**
 * Reddit lead discovery for Teddy Webdev (website / MVP / freelance dev).
 *
 *   npm run growth:teddy-webdev:discover
 *   npm run growth:teddy-webdev:discover -- -q="need website built"
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const runner = path.join(process.cwd(), "scripts/run-growth-teddy-webdev-discover.ts");
const r = spawnSync("npx", ["--yes", "tsx", runner, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: process.env,
  cwd: process.cwd(),
});
process.exit(r.status ?? 1);