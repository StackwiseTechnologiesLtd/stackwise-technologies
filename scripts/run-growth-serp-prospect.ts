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
import { serpProspectRowsToCsv } from "../src/lib/growth/serp-prospect-review";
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

function parseRegionsList(): SerpProspectRegion[] | undefined {
  const raw = argValue("--regions");
  if (!raw) return undefined;
  return raw.split(",").map((part) => {
    const r = part.trim();
    if (r === "us" || r === "ca" || r === "eu") return r;
    throw new Error(`Unknown region in --regions: ${r}`);
  });
}

async function main() {
  if (!(await firecrawlHealth())) {
    console.error(
      "Firecrawl not ready.\n  Self-hosted: npm run integrations:firecrawl:up\n  Cloud: FIRECRAWL_API_BASE + FIRECRAWL_API_KEY in .env.local",
    );
    process.exit(1);
  }

  const dryRun = process.argv.includes("--dry-run");
  const reviewMode = process.argv.includes("--review");
  const region = parseRegion();
  const regionsList = parseRegionsList();
  const customQuery = argValue("-q") ?? argValue("--query");
  const preset = argValue("--preset") === "followup" ? "followup" : "default";
  const regions = regionsList
    ? regionsList
    : customQuery
      ? serpProspectRegions(false, region ?? "us")
      : serpProspectRegions(!region, region);
  const queries = customQuery ? [customQuery] : undefined;

  const maxQueries = Number.parseInt(argValue("--max-queries") ?? (reviewMode ? "2" : "6"), 10);
  const skipTop = Number.parseInt(argValue("--skip-top") ?? (reviewMode ? "4" : "10"), 10);
  const take = Number.parseInt(argValue("--take") ?? (reviewMode ? "6" : "8"), 10);
  const minWeak = Number.parseInt(argValue("--min-weak") ?? (reviewMode ? "0" : "36"), 10);
  const fetchLimit = Number.parseInt(argValue("--fetch-limit") ?? (reviewMode ? "14" : "24"), 10);

  console.log(
    `SERP prospect discover · regions=${regions.join(",")} preset=${preset} review=${reviewMode} dry=${dryRun} skipTop=${skipTop} take=${take} minWeak=${minWeak}\n`,
  );

  const reviewRows: import("../src/lib/growth/serp-prospect-review").SerpProspectReviewRow[] =
    [];

  const result = await runSerpProspectDiscover({
    regions,
    queries,
    queryPreset: preset,
    maxQueriesPerRegion: Number.isFinite(maxQueries) ? maxQueries : 6,
    fetchLimit: Number.isFinite(fetchLimit) ? fetchLimit : 24,
    skipTop: Number.isFinite(skipTop) ? skipTop : 10,
    take: Number.isFinite(take) ? take : 8,
    minWeakScore: Number.isFinite(minWeak) ? minWeak : 36,
    dryRun,
    reviewMode,
    reviewRows,
    ingestReviewInbox: reviewMode && !dryRun,
  });

  console.log("Totals:", result.totals);
  for (const run of result.runs) {
    console.log(
      `  [${run.region}] ${run.query} → weak ${run.weakPassed}/${run.hitsAfterSlice}, leads +${run.leadsCreated}, emails ${run.emailsFound}`,
    );
  }

  if (reviewRows.length > 0) {
    const stamp = new Date().toISOString().slice(0, 10);
    const outDir = path.join(process.cwd(), "exports");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath =
      argValue("--csv") ?? path.join(outDir, `serp-prospect-review-${stamp}.csv`);
    fs.writeFileSync(outPath, serpProspectRowsToCsv(reviewRows), "utf8");
    console.log(`\nReview CSV (${reviewRows.length} rows): ${outPath}`);

    const outreach = reviewRows.filter((row) => row.verdict === "outreach");
    const manual = reviewRows.filter((row) => row.verdict === "manual_review");
    const skip = reviewRows.filter((row) => row.verdict === "skip");
    console.log(
      `Verdicts: outreach=${outreach.length}, manual_review=${manual.length}, skip=${skip.length}`,
    );
    for (const row of [...outreach, ...manual].slice(0, 8)) {
      console.log(
        `  · [${row.verdict}] weak=${row.weakScore} ${row.emails || "phone-only"} — ${row.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 55)}`,
      );
    }
  }

  if (!dryRun && result.totals.leadsCreated > 0) {
    console.log("\nReview: /admin/growth/inbox (channel: SERP prospects)");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});