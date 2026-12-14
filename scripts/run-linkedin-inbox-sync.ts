import { loadEnvLocal } from "./lib/load-env-local.mjs";

loadEnvLocal();

async function main() {
  const { getPlatformSession } = await import("../src/lib/growth/repository");
  const { syncLinkedInInboxWithPlaywright } = await import(
    "../src/lib/growth/run-linkedin-inbox-sync"
  );
  const session = await getPlatformSession("linkedin");
  if (!session?.cookies) {
    console.error("Connect LinkedIn in Growth settings first (npm run growth:connect).");
    process.exit(1);
  }
  const cookies = Array.isArray(session.cookies) ? session.cookies : [];
  const result = await syncLinkedInInboxWithPlaywright(cookies, session.userAgent);
  console.log(
    `Synced LinkedIn inbox: ${result.messages} message thread(s), ${result.notifications} notification(s).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});