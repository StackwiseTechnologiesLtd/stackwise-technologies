import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_TTL_SEC = 60 * 60 * 24 * 7;

function digestSigningSecrets(): string[] {
  const out: string[] = [];
  for (const raw of [
    process.env.AGENCY_ALERT_CRON_SECRET,
    process.env.INTEGRATIONS_INGEST_SECRET,
    process.env.GROWTH_CONNECTOR_SECRET,
  ]) {
    const s = raw?.trim();
    if (s && s.length >= 32 && !out.includes(s)) out.push(s);
  }
  return out;
}

function signWithSecret(secret: string, assetId: string, exp: number): string {
  return createHmac("sha256", secret).update(`${assetId}.${exp}`).digest("hex");
}

export function createDigestAssetToken(assetId: string, ttlSec = DEFAULT_TTL_SEC): {
  exp: number;
  sig: string;
} | null {
  const secrets = digestSigningSecrets();
  if (secrets.length === 0) return null;
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const sig = signWithSecret(secrets[0]!, assetId, exp);
  return { exp, sig };
}

export function verifyDigestAssetToken(
  assetId: string,
  exp: number,
  sig: string,
): boolean {
  if (!assetId || !sig || !Number.isFinite(exp)) return false;
  if (exp < Math.floor(Date.now() / 1000)) return false;
  const secrets = digestSigningSecrets();
  if (secrets.length === 0) return false;
  for (const secret of secrets) {
    const expected = signWithSecret(secret, assetId, exp);
    try {
      if (
        expected.length === sig.length &&
        timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
      ) {
        return true;
      }
    } catch {
      /* length mismatch */
    }
  }
  return false;
}

export function digestAssetPublicUrl(
  baseUrl: string,
  assetId: string,
  ttlSec = DEFAULT_TTL_SEC,
): string | null {
  const token = createDigestAssetToken(assetId, ttlSec);
  if (!token) return null;
  const base = baseUrl.replace(/\/$/, "");
  const q = new URLSearchParams({
    asset: assetId,
    exp: String(token.exp),
    sig: token.sig,
  });
  return `${base}/api/content-calendar/digest-asset?${q.toString()}`;
}