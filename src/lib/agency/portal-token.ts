import { createHash, randomBytes } from "node:crypto";

export const DELIVERY_PORTAL_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export function newDeliveryPortalToken(): string {
  return randomBytes(32).toString("hex");
}

export function isDeliveryPortalToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}

export function hashDeliveryPortalToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function deliveryPortalExpired(expiresAtIso: string, now = Date.now()): boolean {
  const expires = Date.parse(expiresAtIso);
  return !Number.isFinite(expires) || expires <= now;
}