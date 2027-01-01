#!/usr/bin/env node
/**
 * Emma-side client for the Emma bridge (docs/ops/EMMA_BRIDGE_DESIGN.md).
 *
 * This is the tool Emma's scheduled poller runs and Teddy uses for the
 * manual end-to-end test: poll/claim, heartbeat, complete, fail.
 * Requests are HMAC-SHA256 signed over `timestamp + "." + raw body`
 * (headers x-emma-timestamp / x-emma-signature), matching
 * src/lib/ops/emma-bridge/auth.ts. No dependencies.
 *
 * Usage:
 *   node scripts/emma-bridge-client.mjs pending
 *   node scripts/emma-bridge-client.mjs heartbeat <request_id> <claim_token>
 *   node scripts/emma-bridge-client.mjs complete <request_id> <claim_token> [--file <path>]
 *   node scripts/emma-bridge-client.mjs fail <request_id> <claim_token> [--file <path>]
 *
 * complete/fail read the result/error text from --file, or from stdin
 * when --file is omitted (pipe it in; an interactive stdin is refused
 * rather than left hanging).
 *
 * Environment:
 *   EMMA_BRIDGE_SECRET    Shared bridge secret (required, never printed).
 *   EMMA_BRIDGE_BASE_URL  Server base URL
 *                         (default: https://stackwisetechnologies.com;
 *                         --base overrides, e.g. http://127.0.0.1:3000).
 *
 * Exit codes: 0 = ok (pending with no work also exits 0 and prints
 * {"pending":false}), 1 = HTTP/auth/connection error (status and a body
 * excerpt go to stderr), 2 = bad usage or missing secret.
 */
import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const HELP = `Emma bridge client (Emma-side poller + manual e2e test)

Usage:
  node scripts/emma-bridge-client.mjs pending [--base <url>]
  node scripts/emma-bridge-client.mjs heartbeat <request_id> <claim_token> [--base <url>]
  node scripts/emma-bridge-client.mjs complete <request_id> <claim_token> [--file <path>] [--base <url>]
  node scripts/emma-bridge-client.mjs fail <request_id> <claim_token> [--file <path>] [--base <url>]
  node scripts/emma-bridge-client.mjs --help

Commands:
  pending    Poll and claim the oldest queued request. Prints the claim
             JSON (keep claim_token for heartbeat/complete/fail), or
             {"pending":false} when there is no work (HTTP 204).
  heartbeat  Extend the claim lease for long-running work.
  complete   Post the result text (--file, or stdin) back to Marc.
  fail       Post the error text (--file, or stdin) back to Marc.

Environment:
  EMMA_BRIDGE_SECRET    Shared bridge secret (required, never printed)
  EMMA_BRIDGE_BASE_URL  Base URL (default: https://stackwisetechnologies.com)

Exit codes: 0 ok / no work, 1 HTTP or connection error, 2 bad usage.
See docs/ops/EMMA_BRIDGE_DESIGN.md (activation runbook).`;

/** HMAC-SHA256 hex over `timestamp + "." + rawBody`, as auth.ts verifies. */
export function signRequest(secret, timestamp, rawBody) {
  return createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
}

function parseArgs(argv) {
  const opts = { command: null, args: [], file: null, base: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") return { help: true };
    if (arg === "--file" || arg === "--base") {
      i += 1;
      if (!argv[i]) throw new Error(`${arg} needs a value`);
      if (arg === "--file") opts.file = argv[i];
      else opts.base = argv[i];
    } else if (arg.startsWith("--file=")) opts.file = arg.slice("--file=".length);
    else if (arg.startsWith("--base=")) opts.base = arg.slice("--base=".length);
    else if (arg.startsWith("--")) throw new Error(`Unknown flag: ${arg}`);
    else if (!opts.command) opts.command = arg;
    else opts.args.push(arg);
  }
  return opts;
}

async function readTextInput(file, label) {
  if (file) return readFile(file, "utf8");
  if (process.stdin.isTTY) {
    throw new Error(
      `${label} text needed: pass --file <path> or pipe it on stdin`,
    );
  }
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

async function callBridge({ base, secret, method, path, body }) {
  const rawBody = body === undefined ? "" : JSON.stringify(body);
  const timestamp = String(Date.now());
  const headers = {
    "x-emma-timestamp": timestamp,
    "x-emma-signature": signRequest(secret, timestamp, rawBody),
  };
  if (method === "POST") headers["Content-Type"] = "application/json";
  const url = `${base}${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: method === "POST" ? rawBody : undefined,
    });
  } catch (error) {
    console.error(`Could not reach ${url}: ${error.message ?? error}`);
    process.exit(1);
  }
  const text = await res.text();
  if (!res.ok) {
    console.error(`HTTP ${res.status} from ${url}`);
    if (text.trim()) console.error(text.trim().slice(0, 500));
    process.exit(1);
  }
  return { status: res.status, text };
}

function printJsonOrText(text) {
  try {
    console.log(JSON.stringify(JSON.parse(text), null, 2));
  } catch {
    if (text.trim()) console.log(text);
  }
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
  if (opts.help) {
    console.log(HELP);
    return;
  }

  const commands = ["pending", "heartbeat", "complete", "fail"];
  if (!commands.includes(opts.command)) {
    console.error(
      opts.command
        ? `Unknown command: ${opts.command}`
        : "Missing command (pending, heartbeat, complete, or fail)",
    );
    console.error("\n" + HELP);
    process.exit(2);
  }
  const needsClaim = opts.command !== "pending";
  if (needsClaim && opts.args.length !== 2) {
    console.error(`${opts.command} needs <request_id> <claim_token>`);
    process.exit(2);
  }
  if (!needsClaim && opts.args.length !== 0) {
    console.error("pending takes no arguments");
    process.exit(2);
  }
  if (opts.file && opts.command !== "complete" && opts.command !== "fail") {
    console.error("--file only applies to complete and fail");
    process.exit(2);
  }

  const secret = process.env.EMMA_BRIDGE_SECRET?.trim();
  if (!secret) {
    console.error(
      "EMMA_BRIDGE_SECRET is not set (the shared bridge secret; it is never printed)",
    );
    process.exit(2);
  }
  const base = (
    opts.base ||
    process.env.EMMA_BRIDGE_BASE_URL ||
    "https://stackwisetechnologies.com"
  ).replace(/\/$/, "");
  const [requestId, claimToken] = opts.args;

  if (opts.command === "pending") {
    const { status, text } = await callBridge({
      base,
      secret,
      method: "GET",
      path: "/api/emma-bridge/pending",
    });
    if (status === 204) console.log(JSON.stringify({ pending: false }));
    else printJsonOrText(text);
    return;
  }

  if (opts.command === "heartbeat") {
    const { text } = await callBridge({
      base,
      secret,
      method: "POST",
      path: "/api/emma-bridge/heartbeat",
      body: { request_id: requestId, claim_token: claimToken },
    });
    printJsonOrText(text);
    return;
  }

  const label = opts.command === "complete" ? "Result" : "Error";
  let textInput;
  try {
    textInput = (await readTextInput(opts.file, label)).replace(/\n$/, "");
  } catch (error) {
    console.error(String(error.message ?? error));
    process.exit(2);
  }
  if (!textInput.trim()) {
    console.error(`${label} text is empty`);
    process.exit(2);
  }
  const { text } = await callBridge({
    base,
    secret,
    method: "POST",
    path: `/api/emma-bridge/${opts.command}`,
    body:
      opts.command === "complete"
        ? { request_id: requestId, claim_token: claimToken, result_text: textInput }
        : { request_id: requestId, claim_token: claimToken, error_text: textInput },
  });
  printJsonOrText(text);
}

// Run only when invoked directly, so tests can import signRequest.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
