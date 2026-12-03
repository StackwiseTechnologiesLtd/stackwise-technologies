#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const firecrawlDir = path.join(process.cwd(), "vendor/firecrawl");
const base = (process.env.FIRECRAWL_API_BASE ?? "http://localhost:3002").replace(/\/$/, "");

console.log("Docker:");
if (fs.existsSync(path.join(firecrawlDir, "docker-compose.yaml"))) {
  spawnSync("docker", ["compose", "ps"], { stdio: "inherit", cwd: firecrawlDir });
} else {
  console.log("  vendor/firecrawl not cloned");
}

try {
  let ok = false;
  let label = "";
  for (const path of ["/", "/v0/health/readiness"]) {
    const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      ok = true;
      label = `${base}${path}`;
      console.log(`API: OK ${label}`);
      console.log("   ", await res.text());
      break;
    }
  }
  if (!ok) console.log(`API: not ready ${base} (tried / and /v0/health/readiness)`);
} catch (error) {
  console.log(`API: DOWN ${base} (${error instanceof Error ? error.message : "fetch failed"})`);
}
