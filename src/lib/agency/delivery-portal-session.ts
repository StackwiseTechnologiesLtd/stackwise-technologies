import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getBrandPortalSessionSecret } from "@/lib/auth/session-secret";

export const DELIVERY_PORTAL_COOKIE = "sw_delivery_portal";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type DeliveryPortalSession = {
  /** Magic-link invite (hashed token). */
  tokenHash?: string;
  /** Project id link (`/delivery/p/...`) for follow-up emails. */
  projectId?: string;
  email: string;
  exp: number;
};

function encodeBase64Url(data: string): string {
  return btoa(data).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(data: string): string {
  const padded = data.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return atob(padded + pad);
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getBrandPortalSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function encodeSession(payload: DeliveryPortalSession): Promise<string> {
  const encoded = encodeBase64Url(JSON.stringify(payload));
  return sign(encoded).then((signature) => `${encoded}.${signature}`);
}

export async function createDeliveryPortalSessionToken(
  tokenHash: string,
  email: string,
): Promise<string> {
  return encodeSession({
    tokenHash,
    email,
    exp: Date.now() + SESSION_TTL_MS,
  });
}

export async function createDeliveryPortalProjectSessionToken(
  projectId: string,
  email: string,
): Promise<string> {
  return encodeSession({
    projectId,
    email,
    exp: Date.now() + SESSION_TTL_MS,
  });
}

export async function verifyDeliveryPortalSessionToken(
  token: string | undefined,
): Promise<DeliveryPortalSession | null> {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  try {
    const expected = await sign(encoded);
    if (expected.length !== signature.length) return null;
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) {
      mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
    }
    if (mismatch !== 0) return null;

    const payload = JSON.parse(decodeBase64Url(encoded)) as DeliveryPortalSession;
    if (
      !payload.email ||
      !payload.exp ||
      Date.now() > payload.exp ||
      (!payload.tokenHash && !payload.projectId)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function getDeliveryPortalSession(): Promise<DeliveryPortalSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(DELIVERY_PORTAL_COOKIE)?.value;
  return verifyDeliveryPortalSessionToken(token);
}

export function getDeliveryPortalSessionFromRequest(
  request: NextRequest,
): Promise<DeliveryPortalSession | null> {
  const token = request.cookies.get(DELIVERY_PORTAL_COOKIE)?.value;
  return verifyDeliveryPortalSessionToken(token);
}

export async function setDeliveryPortalSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(DELIVERY_PORTAL_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/delivery",
    maxAge: SESSION_TTL_MS / 1000,
  });
}