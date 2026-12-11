#!/usr/bin/env node
/**
 * Daily operator bundle: prod trust checks + agency attention email.
 *   npm run ops:autopilot
 */
import { spawnSync } from "node:child_process";

function run(label, args) {
  console.log(`\n=== ${label} ===\n`);
  const r = spawnSync("npm", args, { stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`${label} failed (exit ${r.status})`);
    process.exit(r.status ?? 1);
  }
}

run("Phase A prod checks", ["run", "ops:phase-a-check", "--", "--prod"]);
console.log(`\n=== Preflight (warnings OK) ===\n`);
spawnSync("npm", ["run", "ops:phase-a-preflight"], { stdio: "inherit" });
run("Agency alerts", ["run", "agency:alerts"]);
console.log("\nAutopilot finished. Harvest still runs on the Mac with Growth cookies (see docs/ops/AUTONOMOUS_OPERATOR.md).");