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
import { teddyPortfolioUrl } from "../src/lib/growth/portfolio-url";

const limitArg = process.argv.find((a) => a.startsWith("--limit="));
const limitPerQuery = limitArg ? Number.parseInt(limitArg.split("=")[1], 10) : 10;
const singleQuery = process.argv.find((a) => a.startsWith("-q="))?.split("=")[1];
const modeArg = process.argv.find((a) => a.startsWith("--mode="))?.split("=")[1];
const mode =
  modeArg === "reddit" || modeArg === "both" || modeArg === "company" ? modeArg : undefined;

async function main() {
  if (!(await firecrawlHealth())) {
    console.error(
      "Firecrawl not ready.\n" +
        "  Self-hosted: unpause Docker → npm run integrations:firecrawl:up\n" +
        "  Cloud: set FIRECRAWL_API_BASE=https://api.firecrawl.dev and FIRECRAWL_API_KEY in .env.local",
    );
    process.exit(1);
  }

  console.log(`Teddy Webdev discover · portfolio ${teddyPortfolioUrl()}\n`);

  const result = await runTeddyWebdevDiscover({
    limitPerQuery: Number.isFinite(limitPerQuery) ? limitPerQuery : 10,
    queries: singleQuery ? [singleQuery] : undefined,
    mode,
  });

  console.log(JSON.stringify(result, null, 2));
  console.log(
    `\nNext: npm run growth:teddy-webdev:outreach -- --dry-run` +
      `\nReview: /admin/growth/inbox (source firecrawl). Apply jobs: npm run growth:x-hiring:run -- --dry`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});