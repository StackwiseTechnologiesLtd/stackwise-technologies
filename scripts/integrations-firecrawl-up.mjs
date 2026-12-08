#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const firecrawlDir = path.join(root, "vendor/firecrawl");
const composeEnvSrc = path.join(root, "deploy/integrations/firecrawl/compose.env");
const composeEnvDst = path.join(firecrawlDir, ".env");

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    stdio: "inherit",
    cwd: opts.cwd ?? root,
    env: { ...process.env, ...opts.env },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function dockerOk() {
  return spawnSync("docker", ["info"], { stdio: "ignore" }).status === 0;
}

/** Capped stack (see docker-compose.lowmem.yaml). Do not raise the Docker VM to fit the upstream 12 GB limits. */
const MIN_DOCKER_MEMORY_GIB = 3.5;

function dockerMemoryGib() {
  const r = spawnSync("docker", ["info", "--format", "{{.MemTotal}}"], {
    encoding: "utf8",
  });
  if (r.status !== 0 || !r.stdout) return null;
  const bytes = Number(String(r.stdout).trim());
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  return bytes / 1024 ** 3;
}

if (!fs.existsSync(path.join(firecrawlDir, "docker-compose.yaml"))) {
  console.error("Missing vendor/firecrawl — run: npm run integrations:firecrawl:clone");
  process.exit(1);
}

if (!dockerOk()) {
  console.error("Docker is not running.");
  process.exit(1);
}

const memGib = dockerMemoryGib();
if (memGib != null && memGib < MIN_DOCKER_MEMORY_GIB) {
  console.error(
    `Docker VM has ~${memGib.toFixed(1)} GiB RAM; the capped Firecrawl stack needs about 3.5 GiB inside Docker.\n` +
      "Do not raise Docker memory on this machine. Free some containers, then run this again.",
  );
  process.exit(1);
}
if (memGib != null) {
  console.log(`Docker VM memory: ~${memGib.toFixed(1)} GiB\n`);
}

if (!fs.existsSync(composeEnvSrc)) {
  console.error("Missing", composeEnvSrc);
  process.exit(1);
}

if (!fs.existsSync(composeEnvDst)) {
  fs.copyFileSync(composeEnvSrc, composeEnvDst);
  console.log("Wrote vendor/firecrawl/.env from deploy/integrations/firecrawl/compose.env");
} else {
  const current = fs.readFileSync(composeEnvDst, "utf8");
  const missing = [];
  for (const line of fs.readFileSync(composeEnvSrc, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const key = trimmed.slice(0, trimmed.indexOf("="));
    if (!new RegExp(`^${key}=`, "m").test(current)) missing.push(trimmed);
  }
  if (missing.length > 0) {
    fs.appendFileSync(composeEnvDst, `\n${missing.join("\n")}\n`);
    console.log("Added low-memory settings to vendor/firecrawl/.env");
  }
}

const composeArgs = [
  "compose",
  "-f",
  "docker-compose.yaml",
  "-f",
  path.join(root, "deploy/integrations/firecrawl/docker-compose.lowmem.yaml"),
];
const services = ["redis", "rabbitmq", "nuq-postgres", "playwright-service", "api"];

console.log("Starting local Firecrawl with a memory cap (no image rebuild)…\n");
run("docker", [...composeArgs, "up", "-d", ...services], { cwd: firecrawlDir });

console.log("\nEnsuring API container is up…");
run("docker", [...composeArgs, "up", "-d", "api"], { cwd: firecrawlDir });
await new Promise((r) => setTimeout(r, 90_000));

async function waitFor(url, maxMs = 900_000) {
  const start = Date.now();
  process.stdout.write(`Waiting for ${url} …`);
  while (Date.now() - start < maxMs) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        console.log(" ready");
        return;
      }
    } catch {
      /* retry */
    }
    process.stdout.write(".");
    await new Promise((r) => setTimeout(r, 5000));
  }
  console.error(`\nTimed out waiting for ${url}`);
  console.error("Check: cd vendor/firecrawl && docker compose logs api");
  process.exit(1);
}

const firecrawlBase = (process.env.FIRECRAWL_API_BASE ?? "http://localhost:3002").replace(/\/$/, "");
await waitFor(`${firecrawlBase}/`);

console.log(`
Local Firecrawl is up.

  API: http://localhost:3002
  Discover leads: npm run growth:firecrawl:discover -- -q "your ICP query" -n 10
  Reddit emails only: npm run growth:reddit:discover
  Admin UI: Growth → Discover

Stop:
  npm run integrations:firecrawl:down
`);
