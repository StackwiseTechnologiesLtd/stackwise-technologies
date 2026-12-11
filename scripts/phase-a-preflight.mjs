#!/usr/bin/env node
/**
 * Read-only Neon report before manual Phase A / IG sign-off.
 * Loads .env.local then .env.prod (prod wins). Needs DATABASE_URL.
 *
 *   npm run ops:phase-a-preflight
 */
import fs from "node:fs";
import path from "node:path";
import { loadEnvLocal } from "./lib/load-env-local.mjs";
import { neon } from "@neondatabase/serverless";

function loadEnvFile(filename, { override = false } = {}) {
  const envPath = path.join(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return false;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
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
    if (override || !process.env[key]) process.env[key] = value;
  }
  return true;
}

function siteBase() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.INSTAGRAM_PUBLIC_BASE_URL?.trim() ||
    "https://stackwisetechnologies.com"
  ).replace(/\/$/, "");
}

function fmt(iso) {
  if (!iso) return "—";
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
  return d.toISOString().slice(0, 16).replace("T", " ");
}

async function main() {
  loadEnvLocal();
  loadEnvFile(".env.prod", { override: true });

  if (!process.env.DATABASE_URL?.trim()) {
    console.error("DATABASE_URL required (.env.local or .env.prod).");
    process.exit(1);
  }

  const sql = neon(process.env.DATABASE_URL);
  const base = siteBase();
  let blockers = 0;

  console.log("Phase A preflight (read-only)\n");
  console.log(`Site: ${base}`);
  console.log(
    `Worker sends: confirm INSTAGRAM_DRY_RUN=0 in .env.prod + npm run cf:secrets (not stored in Neon).\n`,
  );

  const ingestSecret =
    Boolean(process.env.INTEGRATIONS_INGEST_SECRET?.trim()) ||
    Boolean(process.env.GROWTH_CONNECTOR_SECRET?.trim());
  console.log(
    ingestSecret
      ? "Ingest secret: present in env (length OK for local CLI)"
      : "Ingest secret: missing in env — A.T5 CLI will skip",
  );

  const apps = await sql`
    SELECT slug, label FROM instagram_meta_apps ORDER BY created_at
  `;
  const app = apps.find((a) => a.slug === "looial-ig") ?? apps[0];
  if (!app) {
    console.log("\nInstagram: NO meta app row — complete 6.1.T2 in admin.");
    blockers += 1;
  } else {
    console.log(`\nInstagram app: ${app.label} (${app.slug})`);
    const accounts = await sql`
      SELECT username, status, webhook_subscribed, ig_user_id
      FROM instagram_accounts
      WHERE meta_app_id = (SELECT id FROM instagram_meta_apps WHERE slug = ${app.slug} LIMIT 1)
      ORDER BY created_at
    `;
    const active = accounts.filter((a) => a.status === "active");
    if (active.length === 0) {
      console.log("  BLOCKER: no active IG account — /admin/instagram/connection");
      blockers += 1;
    } else {
      for (const a of accounts) {
        const flag =
          a.status === "active" && !a.webhook_subscribed
            ? " ⚠ webhooks flag false (re-subscribe in admin if T4 fails)"
            : "";
        console.log(
          `  @${a.username ?? "?"}  status=${a.status}  webhooks=${a.webhook_subscribed}${flag}`,
        );
      }
    }

    const primaryUsername =
      active.find((a) => a.username === "trylooial")?.username ??
      active.find((a) => a.username === "loo.ial")?.username ??
      active[0]?.username;
    const campaigns = await sql`
      SELECT c.name, c.keyword, c.active, c.media_id, c.trigger_type, a.username
      FROM instagram_campaigns c
      JOIN instagram_accounts a ON a.id = c.account_id
      WHERE c.trigger_type = 'comment'
        AND UPPER(c.keyword) = 'GUIDE'
        AND a.username = ${primaryUsername}
        AND c.media_id NOT LIKE 'media-smoke-%'
      ORDER BY c.created_at DESC
      LIMIT 3
    `;
    const live = campaigns.find((c) => c.active && c.media_id);
    if (!live) {
      console.log("  BLOCKER: no active GUIDE comment campaign — npm run integrations:instagram:61-setup");
      blockers += 1;
    } else {
      console.log(
        `  GUIDE campaign: active on @${live.username}  media_id=${live.media_id}`,
      );
      console.log(`  Manual 6.1.T4: comment GUIDE on that media from a second IG account`);
      console.log(`  Activity log: ${base}/admin/instagram/activity`);
    }

    const deliveries = await sql`
      SELECT status, trigger_type, error_detail, created_at, sent_at
      FROM instagram_deliveries
      ORDER BY created_at DESC
      LIMIT 5
    `;
    console.log("\n  Recent deliveries:");
    if (deliveries.length === 0) {
      console.log("    (none yet — T4 not run on prod)");
    } else {
      for (const d of deliveries) {
        const err = d.error_detail ? `  err=${String(d.error_detail).slice(0, 48)}` : "";
        console.log(
          `    ${fmt(d.created_at)}  ${d.status}  ${d.trigger_type ?? "?"}${err}`,
        );
      }
    }

    const igStatus = await sql`
      SELECT
        (SELECT MAX(received_at) FROM instagram_webhook_receipts) AS last_webhook,
        (SELECT MAX(sent_at) FROM instagram_deliveries WHERE status = 'sent') AS last_send
    `;
    const st = igStatus[0];
    console.log(`  lastWebhookAt: ${fmt(st?.last_webhook)}`);
    console.log(`  lastSendAt: ${fmt(st?.last_send)}`);
  }

  const growth = await sql`
    SELECT platform, session_status, last_health_check_at, last_sync_at, last_error,
      connected_account_label
    FROM growth_platform_credentials
    ORDER BY platform
  `;
  console.log("\nGrowth connector (A.T6):");
  if (growth.length === 0) {
    console.log("  No credentials — npm run growth:connect");
    blockers += 1;
  } else {
    for (const g of growth) {
      if (g.session_status !== "active") {
        console.log(
          `  ⚠ ${g.platform} is ${g.session_status} — run npm run growth:connect when you want harvest again`,
        );
      }
      console.log(
        `  ${g.platform}: ${g.session_status}${g.connected_account_label ? ` (${g.connected_account_label})` : ""}  health=${fmt(g.last_health_check_at)}  sync=${fmt(g.last_sync_at)}`,
      );
      if (g.last_error) console.log(`    last_error: ${String(g.last_error).slice(0, 120)}`);
    }
    console.log(`  Settings: ${base}/admin/growth/settings`);
    console.log("  Then: npm run growth:harvest  (or linkedin hiring run)");
  }

  const ingestEvents = await sql`
    SELECT lead_source, MAX(created_at) AS last_at,
      MAX(created_at) FILTER (WHERE event_type = 'ingest_ok') AS last_ok
    FROM integration_events
    GROUP BY lead_source
    ORDER BY last_at DESC NULLS LAST
    LIMIT 8
  `;
  console.log("\nIntegration ingest events:");
  if (ingestEvents.length === 0) {
    console.log("  (no rows)");
  } else {
    for (const row of ingestEvents) {
      console.log(`  ${row.lead_source}: last=${fmt(row.last_at)}  last_ok=${fmt(row.last_ok)}`);
    }
  }

  const igLeads = await sql`
    SELECT COUNT(*)::int AS n FROM growth_leads WHERE platform = 'instagram'
  `;
  console.log(
    `\nGrowth instagram leads: ${igLeads[0]?.n ?? 0} (6.4.T1 needs bridge + successful DM)`,
  );
  console.log(`  Inbox: ${base}/admin/growth/inbox`);
  console.log(`  CRM promote: Growth inbox → Promote (6.4.T3)`);

  console.log("\nAutomated re-check:");
  console.log("  npm run ops:phase-a-check -- --prod");
  console.log("  npm run integrations:instagram:61-setup");

  const healthStaleDays = 14;
  const now = Date.now();
  for (const g of growth) {
    if (!g.last_health_check_at) continue;
    const age = (now - new Date(g.last_health_check_at).getTime()) / 86_400_000;
    if (age > healthStaleDays) {
      console.log(
        `\n⚠ ${g.platform} health check is ${Math.floor(age)}d old — run harvest/connect before A.T6 sign-off.`,
      );
    }
  }

  const igLeadCount = igLeads[0]?.n ?? 0;
  if (igLeadCount === 0) {
    console.log(
      "\nNote: No growth_leads from Instagram yet — bridge runs after first prod DM *sent* (6.1.T4).",
    );
  }

  if (blockers > 0) {
    console.log(`\n${blockers} blocker(s) above — fix before claiming Phase A / 6.1.T4.`);
    process.exit(1);
  }
  console.log("\nNo DB blockers. Proceed with manual checklist (6.1.T4+).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});