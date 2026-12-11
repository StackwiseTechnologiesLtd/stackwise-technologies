import { createHmac } from "node:crypto";

const COOKIE = "sw_admin_session";

export function adminSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    "stackwise-local-admin-session-secret-32ch-min"
  );
}

/** Signed admin cookie for Playwright / API e2e (matches `devAdminCookie` in instagram-smoke). */
export function buildAdminSessionCookie(email = "e2e@stackwise.test"): string {
  const payload = {
    email,
    exp: Date.now() + 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const sig = createHmac("sha256", adminSessionSecret())
    .update(encoded)
    .digest("hex");
  return `${COOKIE}=${encoded}.${sig}`;
}

export function hasE2eDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}