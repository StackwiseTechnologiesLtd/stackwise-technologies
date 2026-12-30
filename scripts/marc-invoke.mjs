#!/usr/bin/env node
/**
 * Marc tool test harness.
 *
 * Lists the Marc tool catalog or invokes one tool against a running
 * Stackwise server (local dev by default), using a signed admin session
 * cookie minted from ADMIN_SESSION_SECRET — the same HMAC scheme as
 * e2e/helpers/admin-session.ts. No dependencies.
 *
 * Usage:
 *   node scripts/marc-invoke.mjs --list
 *   node scripts/marc-invoke.mjs <actionId> ['<json-args>']
 *   node scripts/marc-invoke.mjs --base http://127.0.0.1:3099 calcom_status
 *   node scripts/marc-invoke.mjs ext_lookup_lead '{"email":"a@b.co"}'
 *
 * Environment:
 *   ADMIN_SESSION_SECRET  Secret the target server verifies cookies with.
 *                         Falls back to the local-dev default used by the
 *                         e2e helper when unset (local servers only).
 *   MARC_INVOKE_BASE      Default base URL (overridden by --base).
 *   MARC_INVOKE_EMAIL     Email in the minted session (default e2e@stackwise.test).
 */
import { createHmac } from "node:crypto";

const HELP = `Marc tool test harness

Usage:
  node scripts/marc-invoke.mjs --list [--base <url>]
  node scripts/marc-invoke.mjs <actionId> ['<json-args>'] [--base <url>]
  node scripts/marc-invoke.mjs --help

Options:
  --list        GET /api/admin/marc/tools and print the catalog
  --base <url>  Server base URL (default: $MARC_INVOKE_BASE or http://127.0.0.1:3000)
  --help, -h    Show this help

Environment:
  ADMIN_SESSION_SECRET  Secret used to sign the admin session cookie.
                        Unset = local-dev default from e2e/helpers/admin-session.ts.
  MARC_INVOKE_EMAIL     Session email (default: e2e@stackwise.test)

Examples:
  node scripts/marc-invoke.mjs --list
  node scripts/marc-invoke.mjs calcom_status
  node scripts/marc-invoke.mjs agency_search '{"query":"Acme"}'
  node scripts/marc-invoke.mjs --base http://127.0.0.1:3099 ext_lookup_lead '{"email":"a@b.co"}'

Exit code is non-zero on HTTP errors, bad arguments, or connection failure.
See docs/ops/MARC_INTEGRATION_GUIDE.md for the full testing loop.`;

function parseArgs(argv) {
  const opts = { list: false, base: null, actionId: null, argsJson: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") return { help: true };
    if (arg === "--list") opts.list = true;
    else if (arg === "--base") {
      i += 1;
      if (!argv[i]) throw new Error("--base needs a URL");
      opts.base = argv[i];
    } else if (arg.startsWith("--base=")) opts.base = arg.slice("--base=".length);
    else if (arg.startsWith("--")) throw new Error(`Unknown flag: ${arg}`);
    else if (!opts.actionId) opts.actionId = arg;
    else if (opts.argsJson === null) opts.argsJson = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return opts;
}

function adminSessionCookie() {
  const secret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    "stackwise-local-admin-session-secret-32ch-min";
  const payload = {
    email: process.env.MARC_INVOKE_EMAIL?.trim() || "e2e@stackwise.test",
    exp: Date.now() + 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const sig = createHmac("sha256", secret).update(encoded).digest("hex");
  return `sw_admin_session=${encoded}.${sig}`;
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(String(error.message ?? error));
    console.error("\n" + HELP);
    process.exit(2);
  }
  if (opts.help || (!opts.list && !opts.actionId)) {
    console.log(HELP);
    process.exit(opts.help ? 0 : 2);
  }

  const base = (opts.base || process.env.MARC_INVOKE_BASE || "http://127.0.0.1:3000").replace(/\/$/, "");
  const headers = { Cookie: adminSessionCookie() };

  let url;
  let init;
  if (opts.list) {
    url = `${base}/api/admin/marc/tools`;
    init = { headers };
  } else {
    let args = {};
    if (opts.argsJson !== null) {
      try {
        args = JSON.parse(opts.argsJson);
      } catch {
        console.error(`Arguments are not valid JSON: ${opts.argsJson}`);
        process.exit(2);
      }
      if (!args || typeof args !== "object" || Array.isArray(args)) {
        console.error("Arguments must be a JSON object, e.g. '{\"query\":\"Acme\"}'");
        process.exit(2);
      }
    }
    url = `${base}/api/admin/marc/tools/invoke`;
    init = {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ action: opts.actionId, arguments: args }),
    };
  }

  let res;
  try {
    res = await fetch(url, init);
  } catch (error) {
    console.error(`Could not reach ${url}: ${error.message ?? error}`);
    console.error("Is the server running? Start one with `npm run dev` or pass --base.");
    process.exit(1);
  }

  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  console.log(body ? JSON.stringify(body, null, 2) : text);
  if (!res.ok) {
    console.error(`HTTP ${res.status} from ${url}`);
    process.exit(1);
  }
}

main();
