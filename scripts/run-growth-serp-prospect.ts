import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  for (const filename of [".env.local", ".env"]) {
    const envPath = path.join(process.cwd(), filename);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (!process.env[key]) process.env[key] = trimmed.slice(eq + 1).trim();
    }
  }
}

loadEnv();

import { firecrawlHealth } from "../src/lib/integrations/firecrawl-client";
import { runSerpProspectDiscover } from "../src/lib/growth/serp-prospect-discover";
import {
  serpProspectRegions,
  type SerpProspectRegion,
} from "../src/lib/growth/serp-prospect-queries";

function argValue(flag: string): string | undefined {
  const pref = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (pref) return pref.slice(flag.length + 1);
  const idx = process.argv.indexOf(flag);
  if (idx !== -1) return process.argv[idx + 1];
  return undefined;
}

function parseRegion(): SerpProspectRegion | undefined {
  const raw = argValue("--region");
  if (!raw) return undefined;
  if (raw === "us" || raw === "ca" || raw === "eu") return raw;
  throw new Error(`Unknown --region ${raw} (use us, ca, eu)`);
}

async function main() {
  if (!(await firecrawlHealth())) {
    console.error(
      "Firecrawl not ready.\n  Self-hosted: npm run integrations:firecrawl:up\n  Cloud: FIRECRAWL_API_BASE + FIRECRAWL_API_KEY in .env.local",
    );
    process.exit(1);
  }

  const dryRun = process.argv.includes("--dry-run");
  const region = parseRegion();
  const customQuery = argValue("-q") ?? argValue("--query");
  const regions = customQuery
    ? serpProspectRegions(false, region ?? "us")
    : serpProspectRegions(!region, region);
  const queries = customQuery ? [customQuery] : undefined;

  const maxQueries = Number.parseInt(argValue("--max-queries") ?? "6", 10);
  const skipTop = Number.parseInt(argValue("--skip-top") ?? "10", 10);
  const take = Number.parseInt(argValue("--take") ?? "8", 10);
  const minWeak = Number.parseInt(argValue("--min-weak") ?? "36", 10);
  const fetchLimit = Number.parseInt(argValue("--fetch-limit") ?? "24", 10);

  console.log(
    `SERP prospect discover · regions=${regions.join(",")} dry=${dryRun} skipTop=${skipTop} take=${take} minWeak=${minWeak}\n`,
  );

  const result = await runSerpProspectDiscover({
    regions,
    queries,
    maxQueriesPerRegion: Number.isFinite(maxQueries) ? maxQueries : 6,
    fetchLimit: Number.isFinite(fetchLimit) ? fetchLimit : 24,
    skipTop: Number.isFinite(skipTop) ? skipTop : 10,
    take: Number.isFinite(take) ? take : 8,
    minWeakScore: Number.isFinite(minWeak) ? minWeak : 36,
    dryRun,
  });

  console.log("Totals:", result.totals);
  for (const run of result.runs) {
    console.log(
      `  [${run.region}] ${run.query} → weak ${run.weakPassed}/${run.hitsAfterSlice}, leads +${run.leadsCreated}, emails ${run.emailsFound}`,
    );
  }

  if (!dryRun && result.totals.leadsCreated > 0) {
    console.log("\nReview: /admin/growth/inbox (channel: SERP prospects)");
    console.log("Outreach: npm run growth:teddy-webdev:outreach -- --skip-discover --dry-run");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});