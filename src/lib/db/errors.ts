import { isDatabaseConfigured } from "@/lib/db/postgres";
import { isTransientDbError } from "@/lib/db/retry";

export function formatDbUserError(error: unknown): string {
  if (!isDatabaseConfigured()) {
    return "DATABASE_URL is not set. Add it to .env.local (local) or Cloudflare secrets (production), then restart the dev server.";
  }
  if (isTransientDbError(error)) {
    return "Could not reach the database (network timeout). Check Wi‑Fi/VPN, then retry. Local check: npm run db:ping";
  }
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes("Too many subrequests")) {
    return "This action hit Cloudflare’s per-request database limit (50 calls). Retry shortly. If it keeps happening, run npm run db:migrate:prod for schema and avoid bulk actions that loop many DB updates in one request.";
  }
  if (
    msg.includes("fetch failed") ||
    msg.includes("connecting to database") ||
    msg.includes("ENOTFOUND") ||
    msg.includes("UND_ERR_CONNECT_TIMEOUT")
  ) {
    return `Database connection failed (${msg}). Verify DATABASE_URL in .env.local, Neon project is active, and run: npm run db:ping`;
  }
  return msg;
}

/** HTTP status for admin API handlers surfacing `formatDbUserError` messages. */
export function dbErrorHttpStatus(message: string): number {
  if (message.includes("db:migrate")) return 503;
  if (
    message.includes("Could not reach") ||
    message.includes("connection failed") ||
    message.includes("DATABASE_URL is not set")
  ) {
    return 503;
  }
  return 500;
}