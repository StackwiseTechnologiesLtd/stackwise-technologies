import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { listInstagramConversations } from "@/lib/instagram/inbox-repository";

function formatTimestampChip(iso: string | Date | null | undefined): string {
  if (!iso) return "none logged yet";
  const text = iso instanceof Date ? iso.toISOString() : String(iso);
  return text.slice(0, 16).replace("T", " ");
}

export async function formatMarcInstagramStatus(): Promise<string> {
  if (!isDatabaseConfigured()) {
    return "I can't reach the database for Instagram status.";
  }

  const status = await getIntegrationsStatus();
  const ig = status.services.find((service) => service.id === "instagram");

  await ensureSchema();
  const sql = getSql();
  const failRows = asRows<{ count: string }>(
    await sql`
      SELECT COUNT(*)::text AS count FROM instagram_deliveries
      WHERE status = 'failed' AND created_at >= NOW() - INTERVAL '24 hours'
    `,
  );
  const failed24h = Number(failRows[0]?.count ?? 0);

  const lines = ["*Instagram*"];
  if (!ig?.configured) {
    lines.push("Not connected — finish Meta OAuth and webhook in admin.");
    lines.push("Open /admin/instagram/connection");
    return lines.join("\n");
  }

  lines.push(`Connected. Last successful send: ${formatTimestampChip(ig.lastSuccessAt)}.`);
  if (failed24h > 0) {
    lines.push(`${failed24h} failed deliver${failed24h === 1 ? "y" : "ies"} in the last 24h.`);
    lines.push("Check /admin/instagram/activity and /admin/instagram/inbox.");
  } else {
    lines.push("No failed deliveries in the last 24h.");
  }
  lines.push("", "Marc can see threads; manual reply is in /admin/instagram/inbox (still asks before any new automation).");
  return lines.join("\n").trim();
}

export async function formatMarcInstagramInboxSummary(): Promise<string> {
  if (!isDatabaseConfigured()) {
    return "I can't reach the database for Instagram inbox.";
  }

  const { conversations, total } = await listInstagramConversations({
    accountIds: null,
    limit: 6,
    offset: 0,
  });

  const lines = ["*Instagram inbox* (campaign threads only)"];
  if (total === 0) {
    lines.push(
      "No threads yet — need a campaign DM and synced messages.",
      "Open /admin/instagram/inbox",
    );
    return lines.join("\n");
  }

  lines.push(`${total} conversation${total === 1 ? "" : "s"} total. Recent:`);
  for (const c of conversations) {
    const who = c.participantUsername ? `@${c.participantUsername}` : c.participantIgsid;
    const preview = (c.lastMessagePreview ?? "—").slice(0, 72);
    lines.push(`• ${who} — ${preview}`);
  }
  lines.push("", "Reply and promote to CRM in /admin/instagram/inbox.");
  return lines.join("\n");
}