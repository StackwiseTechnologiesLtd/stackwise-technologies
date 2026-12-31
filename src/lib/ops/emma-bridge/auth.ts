import { getIntegrationCredential } from "@/lib/integrations/credentials/credentials";

/**
 * Emma bridge request auth: HMAC-SHA256 over `timestamp + "." + raw body`,
 * headers x-emma-signature / x-emma-timestamp, 5-minute replay window.
 * Secret lives in the credentials store (provider emma-bridge, kind custom,
 * payload { secret }); EMMA_BRIDGE_SECRET env is the migration fallback.
 * The secret is cached in-isolate for 10 minutes so idle polls do not query
 * Neon for the credential lookup either.
 */

const SECRET_CACHE_MS = 10 * 60 * 1000;
const REPLAY_WINDOW_MS = 5 * 60 * 1000;

let cachedSecret: { value: string; fetchedAt: number } | null = null;

export function clearEmmaBridgeSecretCacheForTests(): void {
  cachedSecret = null;
}

export async function getEmmaBridgeSecret(): Promise<string | null> {
  if (cachedSecret && Date.now() - cachedSecret.fetchedAt < SECRET_CACHE_MS) {
    return cachedSecret.value;
  }
  let secret: string | null = null;
  try {
    const credential = await getIntegrationCredential("emma-bridge", "custom");
    const payload = credential?.payload as Record<string, string> | undefined;
    secret =
      payload?.secret?.trim() ||
      payload?.sharedSecret?.trim() ||
      payload?.apiKey?.trim() ||
      null;
  } catch {
    secret = null;
  }
  if (!secret) secret = process.env.EMMA_BRIDGE_SECRET?.trim() || null;
  if (secret) cachedSecret = { value: secret, fetchedAt: Date.now() };
  return secret;
}

export async function signEmmaBridgeRequest(
  secret: string,
  timestamp: string,
  rawBody: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${rawBody}`),
  );
  return [...new Uint8Array(signature)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type EmmaBridgeAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 503; error: string };

export async function verifyEmmaBridgeRequest(input: {
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
  now?: number;
}): Promise<EmmaBridgeAuthResult> {
  const secret = await getEmmaBridgeSecret();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error:
        "Emma bridge not configured: store provider emma-bridge (kind custom, payload {\"secret\": \"...\"}) in Admin → Integrations.",
    };
  }
  if (!input.timestamp || !input.signature) {
    return { ok: false, status: 401, error: "Missing Emma bridge signature" };
  }
  const timestampMs = Number(input.timestamp);
  const now = input.now ?? Date.now();
  if (!Number.isFinite(timestampMs) || Math.abs(now - timestampMs) > REPLAY_WINDOW_MS) {
    return { ok: false, status: 401, error: "Emma bridge timestamp outside replay window" };
  }
  const expected = await signEmmaBridgeRequest(secret, input.timestamp, input.rawBody);
  if (!constantTimeEqual(expected, input.signature.trim().toLowerCase())) {
    return { ok: false, status: 401, error: "Invalid Emma bridge signature" };
  }
  return { ok: true };
}

/** Per-isolate poll rate limit: 30/min per IP is generous for a 5-min poller. */
const rateBuckets = new Map<string, { count: number; windowStart: number }>();

export function emmaBridgeRateLimited(key: string, now = Date.now()): boolean {
  const bucket = rateBuckets.get(key);
  if (!bucket || now - bucket.windowStart >= 60_000) {
    rateBuckets.set(key, { count: 1, windowStart: now });
    return false;
  }
  bucket.count += 1;
  return bucket.count > 30;
}
