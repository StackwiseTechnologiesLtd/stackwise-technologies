import { DIGEST_PREFS_SCHEMA_STATEMENTS } from "@/lib/content-calendar/digest-prefs-schema";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { dbErrorHttpStatus, formatDbUserError } from "@/lib/db/errors";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { withDbRetry } from "@/lib/db/retry";
import { toIsoInstant } from "@/lib/content-calendar/dates";
import { normalizeAdminEmail } from "@/lib/otp/identity";

const MIGRATE_HINT =
  "Run npm run db:migrate (local) or npm run db:migrate:prod (production) to apply migrations 0035–0036.";

let digestPrefsTableReady = false;

function isMissingRelationError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.includes("content_calendar_digest_prefs") && msg.includes("does not exist");
}

export function digestPrefsSetupError(error: unknown): string {
  if (isMissingRelationError(error)) {
    return `Notification settings table is missing. ${MIGRATE_HINT}`;
  }
  return formatDbUserError(error);
}

export function digestPrefsHttpStatus(error: unknown): number {
  return dbErrorHttpStatus(digestPrefsSetupError(error));
}

async function ensureDigestPrefsTable(): Promise<void> {
  if (digestPrefsTableReady || !isDatabaseConfigured()) return;
  await withDbRetry("content-calendar-digest-prefs-schema", async () => {
    await ensureSchema();
    const sql = getSql();
    for (const statement of DIGEST_PREFS_SCHEMA_STATEMENTS) {
      await sql.query(statement);
    }
  });
  digestPrefsTableReady = true;
}

export type ContentCalendarDigestPrefs = {
  email: string;
  dailyDigestEnabled: boolean;
  includeLinkedin: boolean;
  includeX: boolean;
  includeTrendingX: boolean;
  includeExpiredRecycle: boolean;
  lookAheadDays: number;
  expiredLookbackDays: number;
  lastSentAt: string | null;
  updatedAt: string;
};

type PrefsRow = {
  email: string;
  daily_digest_enabled: boolean;
  include_linkedin: boolean;
  include_x: boolean;
  include_trending_x: boolean;
  include_expired_recycle?: boolean;
  look_ahead_days: number;
  expired_lookback_days?: number;
  last_sent_at: string | Date | null;
  updated_at: string | Date;
};

function mapRow(row: PrefsRow): ContentCalendarDigestPrefs {
  return {
    email: row.email,
    dailyDigestEnabled: row.daily_digest_enabled,
    includeLinkedin: row.include_linkedin,
    includeX: row.include_x,
    includeTrendingX: row.include_trending_x,
    includeExpiredRecycle: row.include_expired_recycle ?? true,
    lookAheadDays: row.look_ahead_days,
    expiredLookbackDays: row.expired_lookback_days ?? 60,
    lastSentAt: row.last_sent_at ? toIsoInstant(row.last_sent_at) : null,
    updatedAt: toIsoInstant(row.updated_at),
  };
}

const DEFAULT_PREFS: Omit<ContentCalendarDigestPrefs, "email" | "lastSentAt" | "updatedAt"> = {
  dailyDigestEnabled: true,
  includeLinkedin: true,
  includeX: true,
  includeTrendingX: true,
  includeExpiredRecycle: true,
  lookAheadDays: 7,
  expiredLookbackDays: 60,
};

async function ready() {
  if (!isDatabaseConfigured()) throw new Error("DATABASE_URL is required");
  await ensureDigestPrefsTable();
}

export async function getDigestPrefsForEmail(
  email: string,
): Promise<ContentCalendarDigestPrefs | null> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return null;
  await ready();
  const sql = getSql();
  const rows = asRows<PrefsRow>(
    await sql`
      SELECT *
      FROM content_calendar_digest_prefs
      WHERE email = ${normalized}
      LIMIT 1
    `,
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function ensureDigestPrefsForEmail(
  email: string,
): Promise<ContentCalendarDigestPrefs> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) throw new Error("Invalid email");
  await ready();
  const sql = getSql();
  const existing = await getDigestPrefsForEmail(normalized);
  if (existing) return existing;

  const rows = asRows<PrefsRow>(
    await sql`
      INSERT INTO content_calendar_digest_prefs (
        email, daily_digest_enabled, include_linkedin, include_x,
        include_trending_x, look_ahead_days, include_expired_recycle, expired_lookback_days
      ) VALUES (
        ${normalized},
        ${DEFAULT_PREFS.dailyDigestEnabled},
        ${DEFAULT_PREFS.includeLinkedin},
        ${DEFAULT_PREFS.includeX},
        ${DEFAULT_PREFS.includeTrendingX},
        ${DEFAULT_PREFS.lookAheadDays},
        ${DEFAULT_PREFS.includeExpiredRecycle},
        ${DEFAULT_PREFS.expiredLookbackDays}
      )
      ON CONFLICT (email) DO NOTHING
      RETURNING *
    `,
  );
  if (rows[0]) return mapRow(rows[0]);
  const again = await getDigestPrefsForEmail(normalized);
  if (!again) throw new Error("Failed to load digest prefs");
  return again;
}

export type UpdateDigestPrefsInput = {
  dailyDigestEnabled?: boolean;
  includeLinkedin?: boolean;
  includeX?: boolean;
  includeTrendingX?: boolean;
  includeExpiredRecycle?: boolean;
  lookAheadDays?: number;
  expiredLookbackDays?: number;
};

export async function updateDigestPrefsForEmail(
  email: string,
  input: UpdateDigestPrefsInput,
): Promise<ContentCalendarDigestPrefs> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) throw new Error("Invalid email");
  await ensureDigestPrefsForEmail(normalized);
  await ready();
  const sql = getSql();

  const current = await getDigestPrefsForEmail(normalized);
  if (!current) throw new Error("Prefs missing");

  const dailyDigestEnabled = input.dailyDigestEnabled ?? current.dailyDigestEnabled;
  const includeLinkedin = input.includeLinkedin ?? current.includeLinkedin;
  const includeX = input.includeX ?? current.includeX;
  const includeTrendingX = input.includeTrendingX ?? current.includeTrendingX;
  const includeExpiredRecycle = input.includeExpiredRecycle ?? current.includeExpiredRecycle;
  let lookAheadDays = input.lookAheadDays ?? current.lookAheadDays;
  lookAheadDays = Math.min(30, Math.max(1, lookAheadDays));
  let expiredLookbackDays = input.expiredLookbackDays ?? current.expiredLookbackDays;
  expiredLookbackDays = Math.min(365, Math.max(7, expiredLookbackDays));

  const rows = asRows<PrefsRow>(
    await sql`
      UPDATE content_calendar_digest_prefs
      SET
        daily_digest_enabled = ${dailyDigestEnabled},
        include_linkedin = ${includeLinkedin},
        include_x = ${includeX},
        include_trending_x = ${includeTrendingX},
        include_expired_recycle = ${includeExpiredRecycle},
        look_ahead_days = ${lookAheadDays},
        expired_lookback_days = ${expiredLookbackDays},
        updated_at = NOW()
      WHERE email = ${normalized}
      RETURNING *
    `,
  );
  return mapRow(rows[0]!);
}

export async function listDigestRecipients(): Promise<ContentCalendarDigestPrefs[]> {
  await ready();
  const sql = getSql();
  const rows = asRows<PrefsRow>(
    await sql`
      SELECT *
      FROM content_calendar_digest_prefs
      WHERE daily_digest_enabled = TRUE
      ORDER BY email ASC
    `,
  );
  return rows.map(mapRow);
}

export async function markDigestSent(email: string): Promise<void> {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) return;
  await ready();
  const sql = getSql();
  await sql`
    UPDATE content_calendar_digest_prefs
    SET last_sent_at = NOW(), updated_at = NOW()
    WHERE email = ${normalized}
  `;
}