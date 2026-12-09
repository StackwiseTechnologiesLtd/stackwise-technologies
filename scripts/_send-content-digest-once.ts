import fs from "node:fs";

for (const line of fs.readFileSync(".env.prod", "utf8").split("\n")) {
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
  if (!process.env[key]) process.env[key] = value;
}

process.env.NEXT_PUBLIC_SITE_URL = "https://stackwisetechnologies.com";

const { runContentDailyDigest } = await import("../src/lib/content-calendar/run-daily-digest.ts");
const result = await runContentDailyDigest();
if (!result.ok) {
  console.error("digest failed");
  process.exit(1);
}
console.log(
  JSON.stringify({
    sent: result.sent,
    skipped: result.skipped,
    slackPosted: result.slackPosted,
  }),
);
