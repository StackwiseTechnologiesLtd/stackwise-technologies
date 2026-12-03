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
import { runTeddyWebdevDiscover } from "../src/lib/growth/teddy-webdev-discover";
import { runOutreachCampaign } from "../src/lib/growth/outreach-run";
import { teddyPortfolioUrl } from "../src/lib/growth/portfolio-url";
import { isTeddyWebdevOutreach } from "../src/lib/growth/portfolio-url";

const dryRun = process.argv.includes("--dry-run") || process.argv.includes("--dry");
const skipDiscover = process.argv.includes("--skip-discover");
const limitArg = process.argv.find((a) => a.startsWith("--limit="));
const discoverLimit = limitArg ? Number.parseInt(limitArg.split("=")[1], 10) : 8;

async function main() {
  if (!isTeddyWebdevOutreach()) {
    console.warn("Set GROWTH_OUTREACH_BRAND=teddy-webdev in .env.local for contractor email voice.");
  }

  if (!skipDiscover) {
    if (!(await firecrawlHealth())) {
      console.error("Firecrawl not ready — integrations:firecrawl:up or Firecrawl Cloud API in .env.local");
      process.exit(1);
    }
    console.log(`Teddy discover (company-first) · ${teddyPortfolioUrl()}\n`);
    const discovery = await runTeddyWebdevDiscover({
      limitPerQuery: Number.isFinite(discoverLimit) ? discoverLimit : 8,
      mode: "company",
    });
    console.log("Discover totals:", discovery.totals, "\n");
  }

  const sendLive = !dryRun && process.env.GROWTH_OUTREACH_SEND === "1";
  console.log(
    `Outreach (lead_source=firecrawl, send=${sendLive}, dry=${!sendLive})…`,
  );
  const { run, items } = await runOutreachCampaign({
    limit: 50,
    offset: 0,
    send: sendLive,
    leadSource: "firecrawl",
    createdBy: "cli-teddy-webdev",
    writeExportFiles: true,
  });
  console.log("Outreach run:", run.id, run.totals);
  console.log(`Drafts/items: ${items.length}`);
  if (!sendLive) {
    console.log(
      "Review exports/growth-outreach-report-* and /admin/growth/outreach. Set GROWTH_OUTREACH_SEND=1 to send SMTP.",
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});