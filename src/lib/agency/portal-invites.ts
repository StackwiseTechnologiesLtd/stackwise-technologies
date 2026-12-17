import { randomUUID } from "node:crypto";
import { getAgencyProjectDetail } from "@/lib/agency/projects";
import type { AgencyProjectDetail } from "@/lib/agency/types";
import {
  deliveryPortalExpired,
  DELIVERY_PORTAL_TTL_MS,
  hashDeliveryPortalToken,
  isDeliveryPortalToken,
  newDeliveryPortalToken,
} from "@/lib/agency/portal-token";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";

async function ready() {
  if (!isDatabaseConfigured()) throw new Error("DATABASE_URL is required");
  await ensureSchema();
}

export type DeliveryPortalInvite = {
  id: string;
  projectId: string;
  email: string;
  expiresAt: string;
  revokedAt: string | null;
  lastViewedAt: string | null;
  createdAt: string;
};

type InviteRow = {
  id: string;
  project_id: string;
  email: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  last_viewed_at: string | null;
  created_at: string;
};

function mapInvite(row: InviteRow): DeliveryPortalInvite {
  return {
    id: row.id,
    projectId: row.project_id,
    email: row.email,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    lastViewedAt: row.last_viewed_at,
    createdAt: row.created_at,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function listDeliveryPortalInvites(
  projectId: string,
): Promise<DeliveryPortalInvite[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<InviteRow>(
    await sql`
      SELECT id, project_id, email, token_hash, expires_at, revoked_at, last_viewed_at, created_at
      FROM agency_delivery_portal_invites
      WHERE project_id = ${projectId}::uuid
      ORDER BY created_at DESC
    `,
  );
  return rows.map(mapInvite);
}

export type CreateDeliveryPortalInviteResult = {
  invite: DeliveryPortalInvite;
  portalUrl: string;
  rawToken: string;
};

export async function createDeliveryPortalInvite(params: {
  projectId: string;
  email: string;
  siteOrigin: string;
}): Promise<CreateDeliveryPortalInviteResult> {
  const email = normalizeEmail(params.email);
  if (!email.includes("@")) {
    throw new Error("Invalid email");
  }

  const detail = await getAgencyProjectDetail(params.projectId);
  if (!detail) throw new Error("Project not found");

  const rawToken = newDeliveryPortalToken();
  const tokenHash = hashDeliveryPortalToken(rawToken);
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + DELIVERY_PORTAL_TTL_MS).toISOString();

  await ready();
  const sql = getSql();

  await sql`
    INSERT INTO agency_delivery_portal_invites (
      id, project_id, email, token_hash, expires_at
    ) VALUES (
      ${id}::uuid,
      ${params.projectId}::uuid,
      ${email},
      ${tokenHash},
      ${expiresAt}::timestamptz
    )
    ON CONFLICT (project_id, email) DO UPDATE SET
      token_hash = EXCLUDED.token_hash,
      expires_at = EXCLUDED.expires_at,
      revoked_at = NULL,
      last_viewed_at = NULL,
      created_at = NOW()
  `;

  const rows = asRows<InviteRow>(
    await sql`
      SELECT id, project_id, email, token_hash, expires_at, revoked_at, last_viewed_at, created_at
      FROM agency_delivery_portal_invites
      WHERE project_id = ${params.projectId}::uuid AND email = ${email}
      LIMIT 1
    `,
  );
  const invite = mapInvite(rows[0]!);
  const base = params.siteOrigin.replace(/\/$/, "");
  return {
    invite,
    rawToken,
    portalUrl: `${base}/delivery/${rawToken}`,
  };
}

export async function revokeDeliveryPortalInvite(inviteId: string): Promise<void> {
  await ready();
  const sql = getSql();
  await sql`
    UPDATE agency_delivery_portal_invites
    SET revoked_at = NOW()
    WHERE id = ${inviteId}::uuid AND revoked_at IS NULL
  `;
}

export type DeliveryPortalView = AgencyProjectDetail & {
  viewerEmail: string;
};

export type DeliveryPortalInvitePeek = {
  inviteId: string;
  projectId: string;
  email: string;
};

async function fetchInviteRowByToken(token: string): Promise<InviteRow | null> {
  if (!isDeliveryPortalToken(token)) return null;
  const tokenHash = hashDeliveryPortalToken(token);
  await ready();
  const sql = getSql();
  const rows = asRows<InviteRow>(
    await sql`
      SELECT id, project_id, email, token_hash, expires_at, revoked_at, last_viewed_at, created_at
      FROM agency_delivery_portal_invites
      WHERE token_hash = ${tokenHash}
      LIMIT 1
    `,
  );
  return rows[0] ?? null;
}

export async function peekDeliveryPortalInvite(
  token: string,
): Promise<
  | { status: "ok"; invite: DeliveryPortalInvitePeek }
  | { status: "invalid" | "expired" | "revoked" }
> {
  const row = await fetchInviteRowByToken(token);
  if (!row) return { status: "invalid" };
  if (row.revoked_at) return { status: "revoked" };
  if (deliveryPortalExpired(row.expires_at)) return { status: "expired" };
  return {
    status: "ok",
    invite: {
      inviteId: row.id,
      projectId: row.project_id,
      email: row.email,
    },
  };
}

export async function peekDeliveryPortalProject(
  projectId: string,
): Promise<{ status: "ok" } | { status: "invalid" }> {
  const detail = await getAgencyProjectDetail(projectId);
  if (!detail || detail.project.status === "archived") return { status: "invalid" };
  return { status: "ok" };
}

export async function projectInviteEmailAllowed(
  projectId: string,
  emailInput: string,
): Promise<string | null> {
  const normalized = normalizeEmail(emailInput);
  if (!normalized.includes("@")) return null;
  await ready();
  const sql = getSql();
  const rows = asRows<{ email: string }>(
    await sql`
      SELECT email FROM agency_delivery_portal_invites
      WHERE project_id = ${projectId}::uuid
        AND LOWER(email) = ${normalized}
        AND revoked_at IS NULL
        AND expires_at > NOW()
      LIMIT 1
    `,
  );
  return rows[0]?.email ?? null;
}

export async function listActiveDeliveryPortalInviteEmails(
  projectId: string,
): Promise<string[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<{ email: string }>(
    await sql`
      SELECT email FROM agency_delivery_portal_invites
      WHERE project_id = ${projectId}::uuid
        AND revoked_at IS NULL
        AND expires_at > NOW()
      ORDER BY created_at ASC
    `,
  );
  return rows.map((r) => r.email);
}

export async function resolveDeliveryPortalForProjectViewer(
  projectId: string,
  viewerEmail: string,
): Promise<DeliveryPortalView | "invalid"> {
  const allowed = await projectInviteEmailAllowed(projectId, viewerEmail);
  if (!allowed) return "invalid";
  const detail = await getAgencyProjectDetail(projectId);
  if (!detail || detail.project.status === "archived") return "invalid";

  await ready();
  const sql = getSql();
  await sql`
    UPDATE agency_delivery_portal_invites
    SET last_viewed_at = NOW()
    WHERE project_id = ${projectId}::uuid
      AND LOWER(email) = ${normalizeEmail(viewerEmail)}
      AND revoked_at IS NULL
  `;

  return { ...detail, viewerEmail: allowed };
}

export async function resolveDeliveryPortalForVerifiedViewer(
  token: string,
  viewerEmail: string,
): Promise<DeliveryPortalView | "invalid" | "expired" | "revoked"> {
  const peek = await peekDeliveryPortalInvite(token);
  if (peek.status !== "ok") return peek.status;
  if (normalizeEmail(viewerEmail) !== normalizeEmail(peek.invite.email)) return "invalid";

  const detail = await getAgencyProjectDetail(peek.invite.projectId);
  if (!detail) return "invalid";
  if (detail.project.status === "archived") return "invalid";

  await ready();
  const sql = getSql();
  await sql`
    UPDATE agency_delivery_portal_invites
    SET last_viewed_at = NOW()
    WHERE id = ${peek.invite.inviteId}::uuid
  `;

  return { ...detail, viewerEmail: peek.invite.email };
}

/** @deprecated Use peek + session + resolveDeliveryPortalForVerifiedViewer */
export async function resolveDeliveryPortalToken(
  token: string,
): Promise<DeliveryPortalView | "invalid" | "expired" | "revoked"> {
  const peek = await peekDeliveryPortalInvite(token);
  if (peek.status !== "ok") return peek.status;
  return resolveDeliveryPortalForVerifiedViewer(token, peek.invite.email);
}