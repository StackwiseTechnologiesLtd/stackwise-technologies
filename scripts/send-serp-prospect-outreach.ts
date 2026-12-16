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

import { sendEmail } from "../src/lib/emails/sendEmail";
import { bookingUrl } from "../src/lib/booking";
import { trySendGrowthOutreachEmail } from "../src/lib/growth/outreach-send-one";

const dryRun = process.argv.includes("--dry-run");

type OutreachRow = {
  recipientEmail: string;
  recipientName: string;
  subjectLine: string;
  bodyText: string;
};

function serpProspectOutreach(): OutreachRow[] {
  const book = bookingUrl();

  return [
    {
      recipientEmail: "yahnke@insurer.com",
      recipientName: "Yahnke Insurance",
      subjectLine: "yahnke.com — quote button vs product menu",
      bodyText: `Hi Yahnke Insurance team,

We were reviewing independent agencies in Fargo and landed on yahnke.com. The homepage carries a wide product menu before “Request a Quote,” so someone arriving for one line type has to scan a long nav list first.

We help small business teams clean up that first path on the web (layout, forms, and the steps around quoting). If you want a second opinion, we can walk through the site on a short call and mark what we would change first.

${book}

Stackwise Technologies`,
    },
    {
      recipientEmail: "taylor@tundrainsurance.com",
      recipientName: "Taylor",
      subjectLine: "tundrainsurance.com contact email",
      bodyText: `Hi Taylor,

We came across tundrainsurance.com while looking at independent agencies around Fargo. On the contact side, your email runs through CleanTalk’s decoder, which adds an extra step before someone can copy the address or finish a note.

We build and maintain WordPress sites for small teams. If you want a quick look at the contact flow and quote paths, we can cover that on a 30-minute call.

${book}

Stackwise Technologies`,
    },
    {
      recipientEmail: "info@danecowichita.com",
      recipientName: "Wichita Roofing Pros",
      subjectLine: "wichitaroofingpros.com contact email",
      bodyText: `Hi Wichita Roofing Pros team,

We were looking at roofing contractors in Wichita and opened wichitaroofingpros.com. Your structured data still lists info@danecowichita.com while the public site brands Wichita Roofing Pros. That kind of mismatch shows up when people copy an address from search results or a browser plugin.

We help local teams align contact details, forms, and the path to an inspection request. If you want a second opinion, we can walk through the site on a short call.

${book}

Stackwise Technologies`,
    },
    {
      recipientEmail: "brad@grandslamagency.com",
      recipientName: "Brad",
      subjectLine: "grandslamagency.com contact flow",
      bodyText: `Hi Brad,

We were reviewing independent agencies around Fargo and opened grandslamagency.com. The site runs WordPress with Gravity Forms on the contact side, which usually means small layout or field tweaks turn into plugin work rather than a quick edit.

We maintain sites like this for small teams. If you want a quick look at what visitors hit first and how the contact form behaves, we can cover that on a 30-minute call.

${book}

Stackwise Technologies`,
    },
  ];
}

async function main() {
  if (dryRun) {
    console.log("Dry run — copy only, no SMTP.\n");
  } else if (process.env.GROWTH_OUTREACH_SEND !== "immediate" && process.env.GROWTH_OUTREACH_SEND !== "1") {
    console.error(
      "Refusing live send: set GROWTH_OUTREACH_SEND=immediate (or 1) in .env.local, or pass --dry-run.",
    );
    process.exit(1);
  }

  const onlyArg = process.argv.find((a) => a.startsWith("--only="));
  const onlyEmails = onlyArg
    ?.split("=")[1]
    ?.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const pendingOnly = process.argv.includes("--pending");
  let rows = serpProspectOutreach();
  if (pendingOnly) {
    const alreadySent = new Set([
      "yahnke@insurer.com",
      "taylor@tundrainsurance.com",
    ]);
    rows = rows.filter((r) => !alreadySent.has(r.recipientEmail.toLowerCase()));
  } else if (onlyEmails?.length) {
    const allow = new Set(onlyEmails);
    rows = rows.filter((r) => allow.has(r.recipientEmail.toLowerCase()));
    if (rows.length === 0) {
      console.error(`No draft for: ${onlyEmails.join(", ")}`);
      process.exit(1);
    }
  }
  for (const row of rows) {
    console.log(`\n--- ${row.recipientEmail} ---`);
    console.log(`Subject: ${row.subjectLine}\n${row.bodyText}\n`);

    if (dryRun) continue;

    let result = await trySendGrowthOutreachEmail({
      recipientEmail: row.recipientEmail,
      recipientName: row.recipientName,
      subjectLine: row.subjectLine,
      bodyText: row.bodyText,
    });

    if (
      result.outcome === "invalid_email" &&
      result.reason === "Mail server rejected this address"
    ) {
      console.warn(
        "RCPT probe rejected address; retrying send without mailbox probe (Microsoft 365 often does this).",
      );
      const sent = await sendEmail({
        to: row.recipientEmail,
        template: "growth-outreach",
        version: "0.0.1",
        metadata: {
          displayName: row.recipientName.split(/\s+/)[0] || "there",
          subjectLine: row.subjectLine,
          bodyText: row.bodyText,
          bodyHtml: row.bodyText
            .split(/\n\n+/)
            .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
            .join(""),
        },
      });
      result = sent ? { outcome: "sent" } : { outcome: "smtp_dev_log" };
    }

    console.log("Result:", result);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});