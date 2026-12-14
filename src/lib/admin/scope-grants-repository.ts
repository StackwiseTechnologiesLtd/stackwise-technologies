import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import {
  parsePortalScopeIds,
  type PortalScopeId,
} from "@/lib/admin/portal-scopes";
import { parseFolkAvatarGender, type FolkAvatarGender } from "@/lib/avatars/folk-gender";
import { normalizeAdminEmail } from "@/lib/otp/identity";

async function ready() {
  if (!isDatabaseConfigured()) throw new Error("DATABASE_URL is required");
  await ensureSchema();
}

export type AdminPortalScopeGrant = {
  email: string;
  label: string | null;
  avatarGender: FolkAvatarGender | null;
  scopes: PortalScopeId[];
  instagramAccountId: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
};

function rowToGrant(row: {
  email: string;
  label: string | null;
  avatar_gender: string | null;
  scopes: unknown;
  instagram_account_id: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}): AdminPortalScopeGrant {
  return {
    email: row.email,
    label: row.label,
    avatarGender: parseFolkAvatarGender(row.avatar_gender) ?? null,
    scopes: parsePortalScopeIds(
      typeof row.scopes === "string"
        ? JSON.parse(row.scopes)
        : Array.isArray(row.scopes)
          ? row.scopes
          : [],
    ),
    instagramAccountId: row.instagram_account_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by,
  };
}

export async function listScopeGrants(): Promise<AdminPortalScopeGrant[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<{
    email: string;
    label: string | null;
    avatar_gender: string | null;
    scopes: unknown;
    instagram_account_id: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
  }>(
    await sql`
      SELECT email, label, avatar_gender, scopes, instagram_account_id, created_at, updated_at, created_by
      FROM admin_portal_scope_grants
      ORDER BY email ASC
    `,
  );
  return rows.map(rowToGrant);
}

export async function getScopeGrantForEmail(
  email: string,
): Promise<AdminPortalScopeGrant | null> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;
  await ready();
  const sql = getSql();
  const rows = asRows<{
    email: string;
    label: string | null;
    avatar_gender: string | null;
    scopes: unknown;
    instagram_account_id: string | null;
    created_at: string;
    updated_at: string;
    created_by: string | null;
  }>(
    await sql`
      SELECT email, label, avatar_gender, scopes, instagram_account_id, created_at, updated_at, created_by
      FROM admin_portal_scope_grants
      WHERE LOWER(email) = ${normalized}
      LIMIT 1
    `,
  );
  const row = rows[0];
  return row ? rowToGrant(row) : null;
}

export async function upsertScopeGrant(input: {
  email: string;
  label?: string | null;
  avatarGender?: FolkAvatarGender | null;
  scopes: PortalScopeId[];
  instagramAccountId?: string | null;
  createdBy?: string | null;
}): Promise<AdminPortalScopeGrant> {
  const normalized = normalizeAdminEmail(input.email);
  if (!normalized) throw new Error("Invalid email");
  if (input.scopes.length === 0) throw new Error("At least one scope required");

  await ready();
  const sql = getSql();
  const scopesJson = JSON.stringify(input.scopes);

  const avatarGender = input.avatarGender === undefined ? null : input.avatarGender;

  await sql`
    INSERT INTO admin_portal_scope_grants (
      email, label, avatar_gender, scopes, instagram_account_id, created_by, updated_at
    ) VALUES (
      ${normalized},
      ${input.label ?? null},
      ${avatarGender},
      ${scopesJson}::jsonb,
      ${input.instagramAccountId ?? null}::uuid,
      ${input.createdBy ?? null},
      NOW()
    )
    ON CONFLICT (email) DO UPDATE SET
      label = COALESCE(EXCLUDED.label, admin_portal_scope_grants.label),
      avatar_gender = EXCLUDED.avatar_gender,
      scopes = EXCLUDED.scopes,
      instagram_account_id = EXCLUDED.instagram_account_id,
      created_by = COALESCE(EXCLUDED.created_by, admin_portal_scope_grants.created_by),
      updated_at = NOW()
  `;

  const grant = await getScopeGrantForEmail(normalized);
  if (!grant) throw new Error("Scope grant upsert failed");
  return grant;
}

export async function deleteScopeGrant(email: string): Promise<void> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return;
  await ready();
  const sql = getSql();
  await sql`
    DELETE FROM admin_portal_scope_grants WHERE LOWER(email) = ${normalized}
  `;
}