import { afterEach, describe, expect, it } from "vitest";
import { getAppSecret } from "@/lib/secrets";

const ENV_KEYS = [
  "KPAY_WEBHOOK_SECRET",
  "KPAY_SECRET_KEY",
  "GROWTH_CONNECTOR_SECRET",
  "ADMIN_SESSION_SECRET",
  "GROWTH_CONNECT_TOKEN_SECRET",
] as const;

describe("getAppSecret", () => {
  afterEach(() => {
    for (const key of ENV_KEYS) delete process.env[key];
  });

  it("falls back to ADMIN_SESSION_SECRET for local connect signing", () => {
    process.env.ADMIN_SESSION_SECRET =
      "stackwise-local-admin-session-secret-32ch-min";
    expect(getAppSecret()).toBe(process.env.ADMIN_SESSION_SECRET);
  });
});