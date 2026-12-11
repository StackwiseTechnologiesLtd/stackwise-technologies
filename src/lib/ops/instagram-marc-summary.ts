import { getIntegrationsStatus } from "@/lib/integrations/repository";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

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

  lines.push(
    `Connected. Last successful send: ${ig.lastSuccessAt ? ig.lastSuccessAt.slice(0, 16).replace("T", " ") : "none logged yet"}.`,
  );
  if (failed24h > 0) {
    lines.push(`${failed24h} failed deliver${failed24h === 1 ? "y" : "ies"} in the last 24h.`);
    lines.push("Check /admin/instagram/activity and /admin/instagram/inbox.");
  } else {
    lines.push("No failed deliveries in the last 24h.");
  }
  lines.push("", "Marc can see threads; manual reply is in /admin/instagram/inbox (still asks before any new automation).");
  return lines.join("\n").trim();
}