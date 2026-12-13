import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { crmStageLabels } from "@/lib/crm/types";
import { agencyProjectStatusLabels } from "@/lib/agency/types";
import { contractStatusLabel } from "@/lib/contracts/types";
import type { PipelineStatus } from "@/lib/growth/types";

export type AgencySearchHitKind =
  | "opportunity"
  | "lead"
  | "payment_link"
  | "project"
  | "agreement";

export type AgencySearchHit = {
  kind: AgencySearchHitKind;
  id: string;
  title: string;
  subtitle: string;
  href: string;
};

export function normalizeAgencySearchQuery(raw: string): string | null {
  const q = raw.trim().replace(/\s+/g, " ");
  if (q.length < 2) return null;
  return q.slice(0, 80);
}

/** Escape `%` and `_` for ILIKE literals. */
export function ilikePattern(query: string): string {
  const escaped = query.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
  return `%${escaped}%`;
}

const LIMIT = 8;

export async function searchAgencyEntities(query: string): Promise<AgencySearchHit[]> {
  const normalized = normalizeAgencySearchQuery(query);
  if (!normalized || !isDatabaseConfigured()) return [];

  await ensureSchema();
  const sql = getSql();
  const pattern = ilikePattern(normalized);

  const [
    opportunities,
    leads,
    paymentLinks,
    projects,
    agreements,
  ] = await Promise.all([
    asRows<{ id: string; name: string; stage: string; company_name: string | null }>(
      await sql`
        SELECT o.id, o.name, o.stage, c.name AS company_name
        FROM crm_opportunities o
        LEFT JOIN crm_companies c ON c.id = o.company_id
        WHERE o.stage NOT IN ('lost', 'not_a_fit')
          AND (
            o.name ILIKE ${pattern}
            OR c.name ILIKE ${pattern}
          )
        ORDER BY o.updated_at DESC
        LIMIT ${LIMIT}
      `,
    ),
    asRows<{ id: string; full_name: string; company_name: string | null; pipeline_status: string }>(
      await sql`
        SELECT id, full_name, company_name, pipeline_status
        FROM growth_leads
        WHERE pipeline_status NOT IN ('lost', 'not_a_fit')
          AND (
            full_name ILIKE ${pattern}
            OR COALESCE(company_name, '') ILIKE ${pattern}
            OR COALESCE(email, '') ILIKE ${pattern}
          )
        ORDER BY updated_at DESC
        LIMIT ${LIMIT}
      `,
    ),
    asRows<{ id: string; slug: string; customer_name: string; invoice_number: string; status: string }>(
      await sql`
        SELECT id, slug, customer_name, invoice_number, status
        FROM payment_links
        WHERE slug NOT ILIKE 'demo-%'
          AND (
            customer_name ILIKE ${pattern}
            OR invoice_number ILIKE ${pattern}
            OR customer_email ILIKE ${pattern}
          )
        ORDER BY updated_at DESC
        LIMIT ${LIMIT}
      `,
    ),
    asRows<{ id: string; title: string; client_name: string; status: string }>(
      await sql`
        SELECT id, title, client_name, status
        FROM agency_projects
        WHERE status != 'archived'
          AND (title ILIKE ${pattern} OR client_name ILIKE ${pattern})
        ORDER BY updated_at DESC
        LIMIT ${LIMIT}
      `,
    ),
    asRows<{
      id: string;
      title: string;
      customer_name: string;
      company_name: string | null;
      status: string;
      reference: string;
    }>(
      await sql`
        SELECT id, title, customer_name, company_name, status, reference
        FROM contract_engagements
        WHERE slug NOT ILIKE 'demo-%'
          AND (
            title ILIKE ${pattern}
            OR customer_name ILIKE ${pattern}
            OR COALESCE(company_name, '') ILIKE ${pattern}
            OR reference ILIKE ${pattern}
          )
        ORDER BY updated_at DESC
        LIMIT ${LIMIT}
      `,
    ),
  ]);

  const hits: AgencySearchHit[] = [];

  for (const row of opportunities) {
    const stage = row.stage as PipelineStatus;
    hits.push({
      kind: "opportunity",
      id: row.id,
      title: row.name,
      subtitle: [row.company_name, crmStageLabels[stage] ?? row.stage].filter(Boolean).join(" · "),
      href: `/admin/crm/opportunities/${row.id}`,
    });
  }

  for (const row of leads) {
    hits.push({
      kind: "lead",
      id: row.id,
      title: row.full_name,
      subtitle: [row.company_name, row.pipeline_status.replaceAll("_", " ")].filter(Boolean).join(" · "),
      href: "/admin/growth/inbox",
    });
  }

  for (const row of paymentLinks) {
    hits.push({
      kind: "payment_link",
      id: row.id,
      title: row.invoice_number,
      subtitle: `${row.customer_name} · ${row.status.replaceAll("_", " ")}`,
      href: `/admin/payment-links/${row.id}`,
    });
  }

  for (const row of projects) {
    hits.push({
      kind: "project",
      id: row.id,
      title: row.title,
      subtitle: `${row.client_name} · ${agencyProjectStatusLabels[row.status as keyof typeof agencyProjectStatusLabels] ?? row.status}`,
      href: `/admin/projects/${row.id}`,
    });
  }

  for (const row of agreements) {
    hits.push({
      kind: "agreement",
      id: row.id,
      title: row.title,
      subtitle: `${row.company_name ?? row.customer_name} · ${contractStatusLabel(row.status as Parameters<typeof contractStatusLabel>[0])}`,
      href: `/admin/contracts/${row.id}`,
    });
  }

  return hits;
}