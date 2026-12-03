import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { normalizeAdminEmail } from "@/lib/otp/identity";

async function ready() {
  if (!isDatabaseConfigured()) throw new Error("DATABASE_URL is required");
  await ensureSchema();
}

export type ContentCalendarOperatorGrant = {
  id: string;
  email: string;
  label: string | null;
  createdAt: string;
  createdBy: string | null;
};

export async function listContentCalendarGrants(): Promise<ContentCalendarOperatorGrant[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<{
    id: string;
    email: string;
    label: string | null;
    created_at: string;
    created_by: string | null;
  }>(
    await sql`
      SELECT id, email, label, created_at, created_by
      FROM content_calendar_operator_grants
      ORDER BY email ASC
    `,
  );
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    label: row.label,
    createdAt: row.created_at,
    createdBy: row.created_by,
  }));
}

export async function getContentCalendarGrantForEmail(
  email: string,
): Promise<ContentCalendarOperatorGrant | null> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;
  await ready();
  const sql = getSql();
  const rows = asRows<{
    id: string;
    email: string;
    label: string | null;
    created_at: string;
    created_by: string | null;
  }>(
    await sql`
      SELECT id, email, label, created_at, created_by
      FROM content_calendar_operator_grants
      WHERE LOWER(email) = ${normalized}
      LIMIT 1
    `,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    label: row.label,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

export async function upsertContentCalendarGrant(input: {
  email: string;
  label?: string | null;
  createdBy?: string | null;
}): Promise<ContentCalendarOperatorGrant> {
  const normalized = normalizeAdminEmail(input.email);
  if (!normalized) throw new Error("Invalid email");

  await ready();
  const sql = getSql();
  const existing = await getContentCalendarGrantForEmail(normalized);
  const id = existing?.id ?? crypto.randomUUID();

  if (existing) {
    await sql`
      UPDATE content_calendar_operator_grants SET
        label = COALESCE(${input.label ?? null}, label),
        created_by = COALESCE(${input.createdBy ?? null}, created_by)
      WHERE id = ${id}::uuid
    `;
  } else {
    await sql`
      INSERT INTO content_calendar_operator_grants (
        id, email, label, created_by
      ) VALUES (
        ${id}::uuid,
        ${normalized},
        ${input.label ?? null},
        ${input.createdBy ?? null}
      )
    `;
  }

  const grant = await getContentCalendarGrantForEmail(normalized);
  if (!grant) throw new Error("Grant upsert failed");
  return grant;
}

export async function deleteContentCalendarGrant(id: string): Promise<void> {
  await ready();
  const sql = getSql();
  await sql`DELETE FROM content_calendar_operator_grants WHERE id = ${id}::uuid`;
}