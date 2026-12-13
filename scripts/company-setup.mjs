#!/usr/bin/env node
/**
 * Non-destructive company stack checks (local + attention preview).
 *   npm run ops:company-setup
 */
import { spawnSync } from "node:child_process";

function run(label, args, { optional = false } = {}) {
  console.log(`\n=== ${label} ===\n`);
  const r = spawnSync("npm", args, { stdio: "inherit" });
  if (r.status !== 0) {
    if (optional) {
      console.warn(`(optional) ${label} failed — fix before prod deploy`);
      return false;
    }
    console.error(`${label} failed (exit ${r.status})`);
    process.exit(r.status ?? 1);
  }
  return true;
}

run("Secrets scan", ["run", "check:no-secrets"]);
run("Database ping", ["run", "db:ping"], { optional: true });
run("Unit tests (spot)", ["test", "--", "--run", "src/lib/agency/portal-token.test.ts", "src/lib/admin/agency-attention.test.ts"]);
run("Agency attention preview", ["run", "agency:alerts:preview"], { optional: true });
run("Invoice reminders dry", ["run", "agency:invoice-reminders", "--", "--dry", "--force"], {
  optional: true,
});

console.log("\nCompany setup checks finished.");
console.log("Next: docs/ops/COMPANY_SETUP_RUNBOOK.md — migrate prod, cf:secrets, deploy, Phase A manual rows.");