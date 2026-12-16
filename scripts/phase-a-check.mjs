#!/usr/bin/env node
/**
 * Automatable Phase 0 + partial Phase A checks (see docs/ops/PHASE_A_MANUAL_CHECKLIST.md).
 *
 *   node scripts/phase-a-check.mjs              # local: secrets, wrangler vars, test
 *   node scripts/phase-a-check.mjs --lint         # include eslint
 *   node scripts/phase-a-check.mjs --prod         # prod webhook + ingest (needs .env.prod + DATABASE_URL)
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { defaultIngestUrl, loadEnvLocal } from "./lib/load-env-local.mjs";
import { neon } from "@neondatabase/serverless";

const args = new Set(process.argv.slice(2));
const withLint = args.has("--lint");
const prod = args.has("--prod");

async function step(label, fn) {
  process.stdout.write(`• ${label}… `);
  try {
    const result = await fn();
    const ok = result !== false;
    console.log(ok ? "OK" : "FAIL");
    return ok;
  } catch (err) {
    console.log("FAIL");
    console.error(err instanceof Error ? err.message : err);
    return false;
  }
}

function runNpm(script, npmArgs = []) {
  const r = spawnSync("npm", ["run", script, ...npmArgs], { stdio: "inherit" });
  return r.status === 0;
}

function runNode(script) {
  const r = spawnSync(process.execPath, [script], { stdio: "inherit" });
  return r.status === 0;
}

/** Non-secret Worker vars allowed in git (see docs/ops/CAL_COM.md). */
const ALLOWED_WRANGLER_VAR_KEYS = new Set(["CAL_COM_API_KEY_EXPIRES_AT"]);

function wranglerVarsSafe() {
  const file = path.join(process.cwd(), "wrangler.jsonc");
  const text = fs.readFileSync(file, "utf8");
  const match = text.match(/"vars"\s*:\s*(\{[\s\S]*?\})/);
  if (!match) throw new Error("Could not parse vars in wrangler.jsonc");
  const raw = match[1]
    .replace(/\/\/[^\n]*/g, "")
    .replace(/,(\s*[}\]])/g, "$1");
  let vars;
  try {
    vars = JSON.parse(raw);
  } catch {
    throw new Error(`Could not parse wrangler.jsonc vars JSON: ${match[1].slice(0, 80)}`);
  }
  const keys = Object.keys(vars);
  const bad = keys.filter((k) => !ALLOWED_WRANGLER_VAR_KEYS.has(k));
  if (bad.length) {
    throw new Error(
      `wrangler.jsonc vars must be empty or only ${[...ALLOWED_WRANGLER_VAR_KEYS].join(", ")}; extra: ${bad.join(", ")}`,
    );
  }
}

async function probeMetaWebhook(host, slug, verifyToken) {
  const challenge = `phase-a-${Date.now()}`;
  const url = new URL(`${host.replace(/\/$/, "")}/api/webhooks/meta/${slug}`);
  url.searchParams.set("hub.mode", "subscribe");
  url.searchParams.set("hub.verify_token", verifyToken);
  url.searchParams.set("hub.challenge", challenge);
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  const body = await res.text();
  if (!res.ok || body !== challenge) {
    throw new Error(`HTTP ${res.status}, body ${body.slice(0, 60)}`);
  }
}

async function probeIngest(secret, url) {
  const payload = {
    source: "huginn",
    platform: "linkedin",
    authorName: "Phase A ingest probe",
    bodyText: `Phase A probe ${Date.now()} — we need a developer to harden our MVP before production launch.`,
    sourceUrl: `https://www.linkedin.com/posts/stackwise-phase-a-probe-${Date.now()}`,
    postedAt: new Date().toISOString(),
  };
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });
  const text = await res.text();
  if (res.ok || res.status === 409) return;
  throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
}

function loadEnvFile(filename, { override = false } = {}) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return false;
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
    if (override || !process.env[key]) process.env[key] = value;
  }
  return true;
}

async function main() {
  let allOk = true;

  allOk = (await step("check-no-secrets", async () => runNode("scripts/check-no-secrets.mjs"))) && allOk;
  allOk =
    (await step("wrangler.jsonc vars (no secrets)", async () => {
      wranglerVarsSafe();
    })) && allOk;

  if (withLint) {
    allOk = (await step("eslint (npm run lint)", async () => runNpm("lint"))) && allOk;
  }

  allOk = (await step("vitest", async () => runNpm("test", ["--", "--run"]))) && allOk;

  if (prod) {
    loadEnvLocal();
    const loadedProd = loadEnvFile(".env.prod", { override: true });
    if (!loadedProd) {
      console.error("• --prod needs .env.prod in repo root");
      allOk = false;
    } else {
      const host =
        process.env.INSTAGRAM_61_WEBHOOK_HOST?.trim() ||
        process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
        "https://stackwisetechnologies.com";

      if (!process.env.DATABASE_URL?.trim()) {
        console.log("• prod webhook (looial-ig)… SKIP (no DATABASE_URL)");
      } else {
        allOk =
          (await step("prod webhook (looial-ig)", async () => {
            const sql = neon(process.env.DATABASE_URL);
            const rows = await sql`
              SELECT slug, webhook_verify_token FROM instagram_meta_apps
              WHERE slug = 'looial-ig' LIMIT 1
            `;
            const app = rows[0];
            if (!app) throw new Error("No instagram_meta_apps row for looial-ig");
            await probeMetaWebhook(host, app.slug, app.webhook_verify_token);
          })) && allOk;
      }

      const secret =
        process.env.INTEGRATIONS_INGEST_SECRET?.trim() ||
        process.env.GROWTH_CONNECTOR_SECRET?.trim();
      if (secret && secret.length >= 32) {
        const ingestUrl = defaultIngestUrl();
        allOk =
          (await step(`prod ingest POST (${new URL(ingestUrl).host})`, async () => {
            await probeIngest(secret, ingestUrl);
          })) && allOk;
      } else {
        console.log("• prod ingest… SKIP (set INTEGRATIONS_INGEST_SECRET in .env.prod)");
      }
    }
  }

  console.log("");
  if (allOk) {
    console.log(
      "Automatable checks passed. Finish Phase A with manual IG (6.1.T4–6.4) + connector harvest (A.T6).",
    );
    process.exit(0);
  }
  console.log("One or more checks failed. See docs/ops/PHASE_A_MANUAL_CHECKLIST.md.");
  process.exit(1);
}

await main();