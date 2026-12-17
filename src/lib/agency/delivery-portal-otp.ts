import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import { sendEmail } from "@/lib/emails/sendEmail";
import { hashString } from "@/lib/crypto/hash";
import { assertOtpNotLocked, clearOtpVerifyAttempts, recordOtpVerifyFailure } from "@/lib/otp/lockout";
import { assertOtpSendAllowed, markOtpSendSuccess } from "@/lib/otp/throttle";
import { normalizeAdminEmail } from "@/lib/otp/identity";
import {
  hashDeliveryPortalToken,
  isDeliveryPortalToken,
} from "@/lib/agency/portal-token";
import {
  createDeliveryPortalProjectSessionToken,
  createDeliveryPortalSessionToken,
  setDeliveryPortalSessionCookie,
} from "@/lib/agency/delivery-portal-session";
import {
  peekDeliveryPortalInvite,
  peekDeliveryPortalProject,
  projectInviteEmailAllowed,
} from "@/lib/agency/portal-invites";

const OTP_TTL_MS = 15 * 60 * 1000;
const isProduction = process.env.NODE_ENV === "production";

const memoryOtps = new Map<string, { otp: string; expiresAt: number }>();

function generateOtp(): string {
  const value = (crypto.getRandomValues(new Uint32Array(1))[0] % 900_000) + 100_000;
  return String(value);
}

export async function deliveryPortalOtpSubjectHash(tokenHash: string): Promise<string> {
  return hashString(`delivery-portal:${tokenHash}`);
}

export async function deliveryPortalProjectOtpSubjectHash(projectId: string): Promise<string> {
  return hashString(`delivery-portal-project:${projectId}`);
}

function normalizeInviteEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function storeOtp(subjectHash: string, otp: string, expiresAt: Date): Promise<void> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM admin_otps WHERE subject_hash = ${subjectHash}`;
    await sql`
      INSERT INTO admin_otps (id, subject_hash, otp, expires_at)
      VALUES (${crypto.randomUUID()}::uuid, ${subjectHash}, ${otp}, ${expiresAt.toISOString()})
    `;
  } else {
    memoryOtps.set(subjectHash, { otp, expiresAt: expiresAt.getTime() });
  }
}

async function verifyStoredOtp(subjectHash: string, otp: string): Promise<boolean> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = asRows<{ otp: string }>(await sql`
      SELECT otp FROM admin_otps
      WHERE subject_hash = ${subjectHash}
        AND otp = ${otp}
        AND expires_at > NOW()
      LIMIT 1
    `);
    if (rows[0]) {
      await sql`DELETE FROM admin_otps WHERE subject_hash = ${subjectHash}`;
      return true;
    }
    return false;
  }
  const entry = memoryOtps.get(subjectHash);
  if (entry && entry.otp === otp && entry.expiresAt > Date.now()) {
    memoryOtps.delete(subjectHash);
    return true;
  }
  return false;
}

/** One-time access code for the invite email (also usable as ?code= on first open). */
export async function issueDeliveryPortalAccessCode(rawToken: string): Promise<string> {
  if (!isDeliveryPortalToken(rawToken)) {
    throw new Error("Invalid portal token");
  }
  const peek = await peekDeliveryPortalInvite(rawToken);
  if (peek.status !== "ok") {
    throw new Error("Invite not active");
  }
  const tokenHash = hashDeliveryPortalToken(rawToken);
  const subjectHash = await deliveryPortalOtpSubjectHash(tokenHash);
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await storeOtp(subjectHash, otp, expiresAt);
  if (!isProduction) {
    console.info(
      `[delivery-portal] invite access code=${otp} email=${peek.invite.email}`,
    );
  }
  return otp;
}

export async function sendDeliveryPortalLoginOtp(
  rawToken: string,
  emailInput: string,
): Promise<{ success: boolean; dispatched: boolean; sent: boolean }> {
  if (!isDeliveryPortalToken(rawToken)) {
    throw new Error("Invalid link");
  }

  const peek = await peekDeliveryPortalInvite(rawToken);
  if (peek.status !== "ok") {
    throw new Error("This link is no longer active");
  }

  const normalized = normalizeAdminEmail(emailInput);
  const invited = normalizeInviteEmail(peek.invite.email);
  const tokenHash = hashDeliveryPortalToken(rawToken);
  const subjectHash = await deliveryPortalOtpSubjectHash(tokenHash);

  if (!normalized || normalized !== invited) {
    if (!isProduction) {
      console.info(
        `[delivery-portal] OTP requested for non-invite email (not sent) token=${tokenHash.slice(0, 8)}…`,
      );
    }
    return { success: true, dispatched: false, sent: false };
  }

  await assertOtpNotLocked(subjectHash);
  await assertOtpSendAllowed(subjectHash);

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await storeOtp(subjectHash, otp, expiresAt);

  let sent = false;
  try {
    await sendEmail({
      to: normalized,
      template: "login-otp",
      version: "0.0.1",
      metadata: {
        otp,
        displayName: normalized.split("@")[0] ?? "there",
        brandSubtitle: "Project delivery",
        preheader: "Your delivery status verification code",
        subject: `Your delivery status code: ${otp}`,
      },
    });
    sent = true;
    await markOtpSendSuccess(subjectHash);
  } catch (error) {
    if (!isProduction) {
      console.info(`[delivery-portal] email failed, dev code=${otp}`, error);
    } else {
      throw error;
    }
  }

  if (!isProduction) {
    console.info(`[delivery-portal] code=${otp} email=${normalized} sent=${sent}`);
  }

  return { success: true, dispatched: true, sent };
}

export async function verifyDeliveryPortalLoginOtp(
  rawToken: string,
  emailInput: string,
  otp: string,
): Promise<{ email: string }> {
  if (!isDeliveryPortalToken(rawToken)) {
    throw new Error("Invalid link");
  }

  const peek = await peekDeliveryPortalInvite(rawToken);
  if (peek.status !== "ok") {
    throw new Error("This link is no longer active");
  }

  const normalized = normalizeAdminEmail(emailInput);
  const invited = normalizeInviteEmail(peek.invite.email);
  if (!normalized || normalized !== invited) {
    throw new Error("Email does not match this invite");
  }

  const tokenHash = hashDeliveryPortalToken(rawToken);
  const subjectHash = await deliveryPortalOtpSubjectHash(tokenHash);
  await assertOtpNotLocked(subjectHash);

  const valid = await verifyStoredOtp(subjectHash, otp.trim());
  if (!valid) {
    await recordOtpVerifyFailure(subjectHash);
    throw new Error("Invalid or expired code");
  }

  await clearOtpVerifyAttempts(subjectHash);
  const sessionToken = await createDeliveryPortalSessionToken(tokenHash, normalized);
  await setDeliveryPortalSessionCookie(sessionToken);
  return { email: normalized };
}

/** Verify code without email (invite email implied). Used for ?code= links from invite email. */
export async function verifyDeliveryPortalAccessCode(
  rawToken: string,
  otp: string,
): Promise<{ email: string } | null> {
  if (!isDeliveryPortalToken(rawToken)) return null;
  const peek = await peekDeliveryPortalInvite(rawToken);
  if (peek.status !== "ok") return null;

  const tokenHash = hashDeliveryPortalToken(rawToken);
  const subjectHash = await deliveryPortalOtpSubjectHash(tokenHash);
  const valid = await verifyStoredOtp(subjectHash, otp.trim());
  if (!valid) return null;

  await clearOtpVerifyAttempts(subjectHash);
  const email = normalizeInviteEmail(peek.invite.email);
  const sessionToken = await createDeliveryPortalSessionToken(tokenHash, email);
  await setDeliveryPortalSessionCookie(sessionToken);
  return { email };
}

export async function issueDeliveryPortalProjectAccessCode(projectId: string): Promise<string> {
  const peek = await peekDeliveryPortalProject(projectId);
  if (peek.status !== "ok") throw new Error("Project not available");
  const subjectHash = await deliveryPortalProjectOtpSubjectHash(projectId);
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await storeOtp(subjectHash, otp, expiresAt);
  if (!isProduction) {
    console.info(`[delivery-portal] project access code=${otp} project=${projectId}`);
  }
  return otp;
}

export async function sendDeliveryPortalProjectLoginOtp(
  projectId: string,
  emailInput: string,
): Promise<{ success: boolean; dispatched: boolean; sent: boolean }> {
  const peek = await peekDeliveryPortalProject(projectId);
  if (peek.status !== "ok") throw new Error("This project is not available");

  const allowed = await projectInviteEmailAllowed(projectId, emailInput);
  const normalized = normalizeAdminEmail(emailInput);
  const subjectHash = await deliveryPortalProjectOtpSubjectHash(projectId);

  if (!normalized || !allowed) {
    if (!isProduction) {
      console.info(`[delivery-portal] project OTP not sent — email not invited project=${projectId}`);
    }
    return { success: true, dispatched: false, sent: false };
  }

  await assertOtpNotLocked(subjectHash);
  await assertOtpSendAllowed(subjectHash);

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await storeOtp(subjectHash, otp, expiresAt);

  let sent = false;
  try {
    await sendEmail({
      to: normalized,
      template: "login-otp",
      version: "0.0.1",
      metadata: {
        otp,
        displayName: normalized.split("@")[0] ?? "there",
        brandSubtitle: "Project delivery",
        preheader: "Your delivery status verification code",
        subject: `Your delivery status code: ${otp}`,
      },
    });
    sent = true;
    await markOtpSendSuccess(subjectHash);
  } catch (error) {
    if (!isProduction) {
      console.info(`[delivery-portal] email failed, dev code=${otp}`, error);
    } else {
      throw error;
    }
  }

  return { success: true, dispatched: true, sent };
}

export async function verifyDeliveryPortalProjectLoginOtp(
  projectId: string,
  emailInput: string,
  otp: string,
): Promise<{ email: string }> {
  const peek = await peekDeliveryPortalProject(projectId);
  if (peek.status !== "ok") throw new Error("This project is not available");

  const allowed = await projectInviteEmailAllowed(projectId, emailInput);
  const normalized = normalizeAdminEmail(emailInput);
  if (!normalized || !allowed) {
    throw new Error("Email does not match this invite");
  }

  const subjectHash = await deliveryPortalProjectOtpSubjectHash(projectId);
  await assertOtpNotLocked(subjectHash);

  const valid = await verifyStoredOtp(subjectHash, otp.trim());
  if (!valid) {
    await recordOtpVerifyFailure(subjectHash);
    throw new Error("Invalid or expired code");
  }

  await clearOtpVerifyAttempts(subjectHash);
  const sessionToken = await createDeliveryPortalProjectSessionToken(projectId, normalized);
  await setDeliveryPortalSessionCookie(sessionToken);
  return { email: normalized };
}

export async function verifyDeliveryPortalProjectAccessCode(
  projectId: string,
  otp: string,
): Promise<{ email: string } | null> {
  const peek = await peekDeliveryPortalProject(projectId);
  if (peek.status !== "ok") return null;

  const subjectHash = await deliveryPortalProjectOtpSubjectHash(projectId);
  const valid = await verifyStoredOtp(subjectHash, otp.trim());
  if (!valid) return null;

  const { listActiveDeliveryPortalInviteEmails } = await import("@/lib/agency/portal-invites");
  const emails = await listActiveDeliveryPortalInviteEmails(projectId);
  if (emails.length !== 1) return null;

  const email = normalizeInviteEmail(emails[0]);
  await clearOtpVerifyAttempts(subjectHash);
  const sessionToken = await createDeliveryPortalProjectSessionToken(projectId, email);
  await setDeliveryPortalSessionCookie(sessionToken);
  return { email };
}