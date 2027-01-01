import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const store: Row[] = [];
let dbConfigured = true;
let dbFails = false;

function fakeSql(strings: TemplateStringsArray, ...values: unknown[]) {
  if (dbFails) throw new Error("Neon quota exceeded");
  const text = strings.join("?");
  if (text.includes("INSERT INTO integration_credentials")) {
    const [id, provider, kind, label, ciphertext, iv, metadata, expiresAt] =
      values;
    const existing = store.find(
      (row) =>
        row.provider === provider &&
        row.kind === kind &&
        row.label === label &&
        row.status === "active",
    );
    const now = new Date();
    if (existing) {
      Object.assign(existing, {
        ciphertext,
        iv,
        metadata: JSON.parse(String(metadata)),
        expires_at: expiresAt,
        updated_at: now,
      });
      return Promise.resolve([existing]);
    }
    const row: Row = {
      id,
      provider,
      kind,
      label,
      ciphertext,
      iv,
      metadata: JSON.parse(String(metadata)),
      expires_at: expiresAt,
      refresh_expires_at: null,
      status: "active",
      last_used_at: null,
      last_checked_at: now,
      created_at: now,
      updated_at: now,
    };
    store.push(row);
    return Promise.resolve([row]);
  }
  if (text.includes("FROM integration_credentials") && text.includes("ciphertext")) {
    const [provider] = values;
    return Promise.resolve(
      store.filter(
        (row) => row.provider === provider && row.status === "active",
      ),
    );
  }
  if (text.includes("SET status = 'revoked'")) {
    const [id] = values;
    const row = store.find((entry) => entry.id === id);
    if (!row || row.status === "revoked") return Promise.resolve([]);
    row.status = "revoked";
    return Promise.resolve([{ id }]);
  }
  return Promise.resolve([]);
}
fakeSql.query = (text: string) => {
  if (dbFails) throw new Error("Neon quota exceeded");
  if (text.includes("FROM integration_credentials")) {
    return Promise.resolve(
      store.map((row) =>
        Object.fromEntries(
          Object.entries(row).filter(
            ([key]) => key !== "ciphertext" && key !== "iv",
          ),
        ),
      ),
    );
  }
  return Promise.resolve([]);
};

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => dbConfigured,
  getSql: () => fakeSql,
  asRows: (result: unknown) => result,
}));

import {
  credentialExpiryState,
  formatCredentialHealthLines,
  getIntegrationApiKey,
  getIntegrationCredential,
  listIntegrationCredentials,
  looksLikeSessionExpiry,
  revokeIntegrationCredential,
  sessionCookieHeaders,
  upsertIntegrationCredential,
} from "@/lib/integrations/credentials/credentials";

beforeEach(() => {
  store.length = 0;
  dbConfigured = true;
  dbFails = false;
  process.env.ADMIN_SESSION_SECRET = "test-secret-that-is-at-least-32-chars-long";
  delete process.env.CAL_COM_API_KEY;
  delete process.env.CAL_COM_API_KEY_EXPIRES_AT;
});

afterEach(() => {
  delete process.env.CAL_COM_API_KEY;
});

describe("integration credentials store", () => {
  it("roundtrips an encrypted api key and never lists the secret", async () => {
    await upsertIntegrationCredential({
      provider: "cal-com",
      kind: "api_key",
      payload: { apiKey: "cal_test_key_value" },
      expiresAt: "2027-06-01T00:00:00.000Z",
    });
    expect(store[0].ciphertext).not.toContain("cal_test_key_value");

    const resolved = await getIntegrationCredential("cal-com", "api_key");
    expect(resolved?.source).toBe("store");
    expect(resolved?.payload).toEqual({ apiKey: "cal_test_key_value" });
    expect(resolved?.expiryState).toBe("ok");

    const listed = await listIntegrationCredentials();
    expect(listed).toHaveLength(1);
    expect(JSON.stringify(listed)).not.toContain("cal_test_key_value");
    expect(JSON.stringify(listed)).not.toContain("ciphertext");
    expect(formatCredentialHealthLines(listed)[0]).toContain("cal-com");
    expect(formatCredentialHealthLines(listed)[0]).not.toContain("cal_test");
  });

  it("replaces the active row for the same provider/kind/label", async () => {
    await upsertIntegrationCredential({
      provider: "cal-com",
      kind: "api_key",
      payload: { apiKey: "first" },
    });
    await upsertIntegrationCredential({
      provider: "cal-com",
      kind: "api_key",
      payload: { apiKey: "second" },
    });
    expect(store).toHaveLength(1);
    expect(await getIntegrationApiKey("cal-com")).toBe("second");
  });

  it("falls back to env when no row exists, and when the DB fails", async () => {
    process.env.CAL_COM_API_KEY = "env_key_value";
    const fromEnv = await getIntegrationCredential("calcom", "api_key");
    expect(fromEnv?.source).toBe("env");
    expect(fromEnv?.payload).toEqual({ apiKey: "env_key_value" });

    dbFails = true;
    expect(await getIntegrationApiKey("cal-com")).toBe("env_key_value");

    dbConfigured = false;
    expect(await getIntegrationApiKey("cal-com")).toBe("env_key_value");
  });

  it("returns null when neither store nor env has the credential", async () => {
    expect(await getIntegrationCredential("cal-com", "api_key")).toBeNull();
    expect(await getIntegrationCredential("unknown", "api_key")).toBeNull();
  });

  it("revoked credentials no longer resolve", async () => {
    const saved = await upsertIntegrationCredential({
      provider: "acme",
      kind: "api_key",
      payload: { apiKey: "acme_key" },
    });
    expect(await revokeIntegrationCredential(saved.id)).toBe(true);
    expect(await getIntegrationCredential("acme", "api_key")).toBeNull();
  });

  it("reports expiry states", () => {
    const now = new Date("2026-12-30T00:00:00.000Z");
    expect(credentialExpiryState(null, now).state).toBe("unknown");
    expect(credentialExpiryState("2026-12-01T00:00:00.000Z", now).state).toBe(
      "expired",
    );
    expect(credentialExpiryState("2027-01-05T00:00:00.000Z", now)).toEqual({
      state: "expiring_soon",
      daysToExpiry: 6,
    });
    expect(credentialExpiryState("2027-06-01T00:00:00.000Z", now).state).toBe(
      "ok",
    );
  });

  it("builds session cookie headers and detects expiry", () => {
    expect(
      sessionCookieHeaders({ cookies: ["a=1", "b=2"], userAgent: "UA" }),
    ).toEqual({ Cookie: "a=1; b=2", "User-Agent": "UA" });
    expect(sessionCookieHeaders({ cookies: "a=1" })).toEqual({
      Cookie: "a=1",
    });

    const headers = (location: string | null) => ({
      get: (name: string) => (name === "location" ? location : null),
    });
    expect(looksLikeSessionExpiry({ status: 401 })).toBe(true);
    expect(
      looksLikeSessionExpiry({ status: 302, headers: headers("/login?next=/") }),
    ).toBe(true);
    expect(
      looksLikeSessionExpiry({ status: 302, headers: headers("/dashboard") }),
    ).toBe(false);
    expect(looksLikeSessionExpiry({ status: 200 })).toBe(false);
  });
});
