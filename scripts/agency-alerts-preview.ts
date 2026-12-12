/**
 * Print what the agency alert email would contain (no send).
 * Loads .env.local via the same helper as other ops scripts.
 *
 *   npm run agency:alerts:preview
 */
import { loadEnvLocal } from "./lib/load-env-local.mjs";
import { previewAgencyAlertDigest } from "../src/lib/admin/run-agency-alert-digest";

async function main() {
  loadEnvLocal();

  const preview = await previewAgencyAlertDigest();

  console.log("Agency alert preview");
  console.log(
    "Recipients:",
    preview.recipients.length ? preview.recipients.join(", ") : "(none — set AGENCY_ALERT_EMAILS)",
  );
  console.log("Would send email:", preview.wouldSend);
  console.log("Item count:", preview.items.length);
  if (preview.items.length === 0) {
    console.log("Nothing needs attention — digest skips send.");
    return;
  }
  console.log("");
  for (const item of preview.items) {
    console.log(`[${item.tone}] ${item.label}`);
    console.log(`       ${item.href}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});