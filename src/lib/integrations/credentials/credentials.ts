import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { decryptJson, encryptJson } from "@/lib/growth/crypto";

/**
 * Integration credentials store (migration 0049).
 *
 * Third-party auth lives encrypted in Neon, not in env vars. Env keeps only
 * platform secrets. Legacy env vars remain a read fallback during migration
 * (and when the DB is unavailable, e.g. Neon quota exhausted), so existing
 * pieces keep working with no row present.
 *
 * Secrets are write-only from the outside: list/metadata paths never select
 * ciphertext, and nothing here logs payload values.
 */

export type IntegrationCredentialKind =
  | "api_key"
  | "oauth"
  | "session_cookie"
  | "basic"
  | "custom";

export type IntegrationCredentialStatus =
  | "active"
  | "expired"
  | "revoked"
  | "error";

export type ApiKeyPayload = { apiKey: string };
export type OAuthPayload = {
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  scope?: string;
};
export type SessionCookiePayload = {
  /** Cookie header value ("a=1; b=2") or individual "name=value" pairs. */
  cookies: string | string[];
  userAgent?: string;
};
export type BasicPayload = { username: string; password: string };
export type CustomPayload = Record<string, string>;

export type IntegrationCredentialPayload =
  | ApiKeyPayload
  | OAuthPayload
  | SessionCookiePayload
  | BasicPayload
  | CustomPayload;

export type ExpiryState = "ok" | "expiring_soon" | "expired" | "unknown";

export type IntegrationCredentialMetadata = {
  id: string;
  provider: string;
  kind: IntegrationCredentialKind;
  label: string;
  metadata: Record<string, unknown>;
  expiresAt: string | null;
  refreshExpiresAt: string | null;
  status: IntegrationCredentialStatus;
  expiryState: ExpiryState;
  daysToExpiry: number | null;
  lastUsedAt: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
  source: "store" | "env";
};

export type ResolvedIntegrationCredential = {
  id: string | null;
  provider: string;
  kind: IntegrationCredentialKind;
  label: string;
  payload: IntegrationCredentialPayload;
  metadata: Record<string, unknown>;
  expiresAt: string | null;
  expiryState: ExpiryState;
  source: "store" | "env";
};

const EXPIRING_SOON_DAYS = 14;

/**
 * Legacy env fallback per provider+kind. Used only when no active store row
 * exists or the DB cannot be read. Remove entries as providers migrate.
 */
const ENV_FALLBACKS: Record<
  string,
  { kind: IntegrationCredentialKind; envKey: string; expiresEnvKey?: string }
> = {
  "cal-com": {
    kind: "api_key",
    envKey: "CAL_COM_API_KEY",
    expiresEnvKey: "CAL_COM_API_KEY_EXPIRES_AT",
  },
  calcom: {
    kind: "api_key",
    envKey: "CAL_COM_API_KEY",
    expiresEnvKey: "CAL_COM_API_KEY_EXPIRES_AT",
  },
};

export function credentialExpiryState(
  expiresAt: string | Date | null | undefined,
  now: Date = new Date(),
): { state: ExpiryState; daysToExpiry: number | null } {
  if (!expiresAt) return { state: "unknown", daysToExpiry: null };
  const expiry = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  if (Number.isNaN(expiry.getTime())) {
    return { state: "unknown", daysToExpiry: null };
  }
  const days = Math.ceil((expiry.getTime() - now.getTime()) / 86_400_000);
  if (days < 0) return { state: "expired", daysToExpiry: days };
  if (days <= EXPIRING_SOON_DAYS) {
    return { state: "expiring_soon", daysToExpiry: days };
  }
  return { state: "ok", daysToExpiry: days };
}

type CredentialRow = {
  id: string;
  provider: string;
  kind: IntegrationCredentialKind;
  label: string;
  ciphertext?: string;
  iv?: string;
  metadata: Record<string, unknown> | null;
  expires_at: string | Date | null;
  refresh_expires_at: string | Date | null;
  status: IntegrationCredentialStatus;
  last_used_at: string | Date | null;
  last_checked_at: string | Date | null;
  created_at: string | Date;
  updated_at: string | Date;
};

function iso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toMetadata(row: CredentialRow): IntegrationCredentialMetadata {
  const expiresAt = iso(row.expires_at);
  const { state, daysToExpiry } = credentialExpiryState(expiresAt);
  return {
    id: row.id,
    provider: row.provider,
    kind: row.kind,
    label: row.label,
    metadata: row.metadata ?? {},
    expiresAt,
    refreshExpiresAt: iso(row.refresh_expires_at),
    status: row.status,
    expiryState: row.status === "expired" ? "expired" : state,
    daysToExpiry,
    lastUsedAt: iso(row.last_used_at),
    lastCheckedAt: iso(row.last_checked_at),
    createdAt: iso(row.created_at) ?? "",
    updatedAt: iso(row.updated_at) ?? "",
    source: "store",
  };
}

const METADATA_COLUMNS = `
  id, provider, kind, label, metadata, expires_at, refresh_expires_at,
  status, last_used_at, last_checked_at, created_at, updated_at
`;

/** Metadata only — never selects ciphertext, safe for admin UI and Marc. */
export async function listIntegrationCredentials(): Promise<
  IntegrationCredentialMetadata[]
> {
  if (!isDatabaseConfigured()) return [];
  const sql = getSql();
  const rows = asRows<CredentialRow>(
    await sql.query(
      `SELECT ${METADATA_COLUMNS} FROM integration_credentials
       ORDER BY provider, kind, label`,
    ),
  );
  return rows.map(toMetadata);
}

export type UpsertIntegrationCredentialInput = {
  provider: string;
  kind: IntegrationCredentialKind;
  label?: string;
  payload: IntegrationCredentialPayload;
  metadata?: Record<string, unknown>;
  expiresAt?: string | null;
  refreshExpiresAt?: string | null;
};

/** Create or replace the active credential for provider+kind+label. */
export async function upsertIntegrationCredential(
  input: UpsertIntegrationCredentialInput,
): Promise<IntegrationCredentialMetadata> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is required to store credentials");
  }
  const provider = input.provider.trim().toLowerCase();
  const label = input.label?.trim() || "default";
  if (!provider) throw new Error("provider is required");
  const { ciphertext, iv } = await encryptJson(input.payload);
  const sql = getSql();
  const rows = asRows<CredentialRow>(
    await sql`
      INSERT INTO integration_credentials (
        id, provider, kind, label, ciphertext, iv, metadata,
        expires_at, refresh_expires_at, status, last_checked_at
      ) VALUES (
        ${crypto.randomUUID()}::uuid, ${provider}, ${input.kind}, ${label},
        ${ciphertext}, ${iv},
        ${JSON.stringify(input.metadata ?? {})}::jsonb,
        ${input.expiresAt ?? null}::timestamptz,
        ${input.refreshExpiresAt ?? null}::timestamptz,
        'active', NOW()
      )
      ON CONFLICT (provider, kind, label) WHERE status = 'active'
      DO UPDATE SET
        ciphertext = EXCLUDED.ciphertext,
        iv = EXCLUDED.iv,
        metadata = EXCLUDED.metadata,
        expires_at = EXCLUDED.expires_at,
        refresh_expires_at = EXCLUDED.refresh_expires_at,
        last_checked_at = NOW(),
        updated_at = NOW()
      RETURNING id, provider, kind, label, metadata, expires_at,
        refresh_expires_at, status, last_used_at, last_checked_at,
        created_at, updated_at
    `,
  );
  return toMetadata(rows[0]);
}

export async function revokeIntegrationCredential(
  id: string,
): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      UPDATE integration_credentials
      SET status = 'revoked', updated_at = NOW()
      WHERE id = ${id}::uuid AND status <> 'revoked'
      RETURNING id
    `,
  );
  return rows.length > 0;
}

export async function markIntegrationCredentialExpired(
  id: string,
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const sql = getSql();
    await sql`
      UPDATE integration_credentials
      SET status = 'expired', last_checked_at = NOW(), updated_at = NOW()
      WHERE id = ${id}::uuid AND status = 'active'
    `;
  } catch {
    /* best effort — expiry marking must not break the caller */
  }
}

async function markUsed(id: string): Promise<void> {
  try {
    const sql = getSql();
    await sql`
      UPDATE integration_credentials SET last_used_at = NOW()
      WHERE id = ${id}::uuid
    `;
  } catch {
    /* best effort */
  }
}

function envFallback(
  provider: string,
  kind?: IntegrationCredentialKind,
): ResolvedIntegrationCredential | null {
  const fallback = ENV_FALLBACKS[provider];
  if (!fallback) return null;
  if (kind && kind !== fallback.kind) return null;
  const value = process.env[fallback.envKey]?.trim();
  if (!value) return null;
  const expiresAt = fallback.expiresEnvKey
    ? (process.env[fallback.expiresEnvKey]?.trim() ?? null)
    : null;
  return {
    id: null,
    provider,
    kind: fallback.kind,
    label: "env",
    payload: { apiKey: value },
    metadata: { envKey: fallback.envKey },
    expiresAt,
    expiryState: credentialExpiryState(expiresAt).state,
    source: "env",
  };
}

/**
 * Resolve a credential for a provider: active store row first, legacy env
 * fallback second. DB errors (unavailable, quota, table not yet migrated)
 * degrade to the env fallback instead of throwing.
 */
export async function getIntegrationCredential(
  provider: string,
  kind?: IntegrationCredentialKind,
  label?: string,
): Promise<ResolvedIntegrationCredential | null> {
  const normalized = provider.trim().toLowerCase();
  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      const rows = asRows<CredentialRow>(
        await sql`
          SELECT id, provider, kind, label, ciphertext, iv, metadata,
                 expires_at, refresh_expires_at, status, last_used_at,
                 last_checked_at, created_at, updated_at
          FROM integration_credentials
          WHERE provider = ${normalized}
            AND status = 'active'
            AND (${kind ?? null}::text IS NULL OR kind = ${kind ?? null})
            AND (${label ?? null}::text IS NULL OR label = ${label ?? null})
          ORDER BY (label = 'default') DESC, updated_at DESC
          LIMIT 1
        `,
      );
      const row = rows[0];
      if (row?.ciphertext && row.iv) {
        const payload = await decryptJson<IntegrationCredentialPayload>(
          row.ciphertext,
          row.iv,
        );
        const expiresAt = iso(row.expires_at);
        void markUsed(row.id);
        return {
          id: row.id,
          provider: row.provider,
          kind: row.kind,
          label: row.label,
          payload,
          metadata: row.metadata ?? {},
          expiresAt,
          expiryState: credentialExpiryState(expiresAt).state,
          source: "store",
        };
      }
    } catch {
      /* fall through to env */
    }
  }
  return envFallback(normalized, kind);
}

/** Convenience for api_key providers (Cal.com today). */
export async function getIntegrationApiKey(
  provider: string,
): Promise<string | null> {
  const credential = await getIntegrationCredential(provider, "api_key");
  const payload = credential?.payload as ApiKeyPayload | undefined;
  return payload?.apiKey?.trim() || null;
}

export function sessionCookieHeaders(
  payload: SessionCookiePayload,
): Record<string, string> {
  const cookie = Array.isArray(payload.cookies)
    ? payload.cookies.join("; ")
    : payload.cookies;
  const headers: Record<string, string> = { Cookie: cookie };
  if (payload.userAgent) headers["User-Agent"] = payload.userAgent;
  return headers;
}

/**
 * Heuristic expiry detection for session-cookie calls: auth failures or a
 * redirect to a login page. Callers mark the row expired and prompt for
 * re-capture instead of failing silently.
 */
export function looksLikeSessionExpiry(response: {
  status: number;
  headers?: { get(name: string): string | null };
  url?: string;
}): boolean {
  if (response.status === 401 || response.status === 403) return true;
  const location = response.headers?.get("location") ?? "";
  if (
    response.status >= 300 &&
    response.status < 400 &&
    /\/(login|signin|sign-in|auth)(\b|\/|\?)/i.test(location)
  ) {
    return true;
  }
  if (response.url && /\/(login|signin|sign-in)(\b|\/|\?)/i.test(response.url)) {
    return true;
  }
  return false;
}

/** One-line health summary per credential, safe for Marc (no secrets). */
export function formatCredentialHealthLines(
  credentials: IntegrationCredentialMetadata[],
): string[] {
  if (credentials.length === 0) {
    return ["• Credentials store — no stored credentials yet (env fallback only)"];
  }
  return credentials.map((credential) => {
    const expiry =
      credential.expiryState === "expired"
        ? "expired — re-capture needed"
        : credential.daysToExpiry !== null
          ? `expires in ${credential.daysToExpiry}d`
          : "no expiry recorded";
    return `• ${credential.provider} ${credential.kind} (${credential.label}) — ${credential.status}, ${expiry}`;
  });
}
