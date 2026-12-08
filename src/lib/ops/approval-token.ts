import { createHash, randomBytes } from "node:crypto";

export const APPROVAL_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function newApprovalToken(): string {
  return randomBytes(32).toString("hex");
}

export function isApprovalToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}

export function hashApprovalToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function approvalExpired(expiresAtIso: string, now = Date.now()): boolean {
  const expires = Date.parse(expiresAtIso);
  return !Number.isFinite(expires) || expires <= now;
}
