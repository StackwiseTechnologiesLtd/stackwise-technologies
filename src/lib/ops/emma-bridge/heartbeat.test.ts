import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const store: Row[] = [];

function baseRow(partial: Row): Row {
  const now = new Date();
  return {
    result_text: null,
    result_message_id: null,
    error_text: null,
    claim_token_hash: null,
    claimed_at: null,
    claim_expires_at: null,
    created_at: now,
    updated_at: now,
    ...partial,
  };
}

function leaseLive(row: Row): boolean {
  return Boolean(
    row.claim_expires_at &&
      new Date(String(row.claim_expires_at)).getTime() > Date.now(),
  );
}

function fakeSql(strings: TemplateStringsArray) {
  const text = strings.join("?");
  if (text.includes("COUNT(*)") && text.includes("status = 'queued'")) {
    const n = store.filter(
      (row) =>
        row.status === "queued" &&
        new Date(String(row.expires_at)).getTime() > Date.now(),
    ).length;
    return Promise.resolve([{ n }]);
  }
  if (text.includes("SET status = 'queued'")) {
    for (const row of store) {
      if (row.status === "claimed" && !leaseLive(row)) {
        row.status = "queued";
        row.claim_token_hash = null;
        row.claim_expires_at = null;
      }
    }
    return Promise.resolve([]);
  }
  return Promise.resolve([]);
}

fakeSql.query = (text: string, values: unknown[] = []) => {
  if (text.includes("WHERE idempotency_key")) {
    return Promise.resolve(store.filter((row) => row.idempotency_key === values[0]));
  }
  if (text.includes("INSERT INTO emma_bridge_requests")) {
    const [id, conversationId, requestedBy, prompt, scope, context, key, expiresAt] =
      values;
    if (store.some((row) => row.idempotency_key === key)) {
      return Promise.resolve([]);
    }
    const row = baseRow({
      id,
      conversation_id: conversationId,
      requested_by: requestedBy,
      prompt,
      scope,
      context_json: JSON.parse(String(context)),
      status: "queued",
      idempotency_key: key,
      expires_at: expiresAt,
    });
    store.push(row);
    return Promise.resolve([row]);
  }
  if (text.includes("SET status = 'expired'")) {
    return Promise.resolve([]);
  }
  if (text.includes("SET claim_expires_at")) {
    // Heartbeat: atomic update guarded by status, token hash, live lease.
    const [id, tokenHash, claimExpiresAt] = values;
    const row = store.find(
      (entry) =>
        entry.id === id &&
        entry.status === "claimed" &&
        entry.claim_token_hash === tokenHash &&
        leaseLive(entry),
    );
    if (!row) return Promise.resolve([]);
    row.claim_expires_at = claimExpiresAt;
    return Promise.resolve([row]);
  }
  if (text.includes("SET status = 'claimed'")) {
    const [hash, claimExpiresAt] = values;
    const activeClaim = store.some(
      (row) => row.status === "claimed" && leaseLive(row),
    );
    if (activeClaim) return Promise.resolve([]);
    const next = store.find(
      (row) =>
        row.status === "queued" &&
        new Date(String(row.expires_at)).getTime() > Date.now(),
    );
    if (!next) return Promise.resolve([]);
    next.status = "claimed";
    next.claim_token_hash = hash;
    next.claim_expires_at = claimExpiresAt;
    return Promise.resolve([next]);
  }
  if (text.includes("claim_token_hash FROM emma_bridge_requests")) {
    return Promise.resolve(store.filter((row) => row.id === values[0]));
  }
  if (text.includes("SET status = 'done'")) {
    const [id, resultText, messageId] = values;
    const row = store.find((entry) => entry.id === id && entry.status === "claimed");
    if (!row) return Promise.resolve([]);
    row.status = "done";
    row.result_text = resultText;
    row.result_message_id = messageId;
    return Promise.resolve([row]);
  }
  return Promise.resolve([]);
};

vi.mock("@/lib/db/postgres", () => ({
  isDatabaseConfigured: () => true,
  getSql: () => fakeSql,
  asRows: (result: unknown) => result,
}));
vi.mock("@/lib/db/ensure-schema", () => ({
  ensureSchema: vi.fn(async () => undefined),
}));
vi.mock("@/lib/ops/marc-conversations-repository", () => ({
  appendMarcMessage: vi.fn(async (input: Row) => ({ id: "msg-1", ...input })),
}));
vi.mock("@/lib/integrations/credentials/credentials", () => ({
  getIntegrationCredential: vi.fn(async () => null),
}));

import {
  claimNextEmmaRequest,
  completeEmmaRequest,
  enqueueEmmaRequest,
  extendEmmaClaim,
  EMMA_BRIDGE_CLAIM_LEASE_MS,
} from "@/lib/ops/emma-bridge/repository";
import { setEmmaPendingFlagBackendForTests } from "@/lib/ops/emma-bridge/pending-flag";
import {
  clearEmmaBridgeSecretCacheForTests,
  signEmmaBridgeRequest,
  verifyEmmaBridgeRequest,
} from "@/lib/ops/emma-bridge/auth";
import { handleEmmaHeartbeat } from "@/lib/ops/emma-bridge/http";
import { signRequest } from "../../../../scripts/emma-bridge-client.mjs";

let flag = false;

beforeEach(() => {
  store.length = 0;
  flag = false;
  setEmmaPendingFlagBackendForTests({
    get: async () => flag,
    set: async (pending) => {
      flag = pending;
    },
  });
  clearEmmaBridgeSecretCacheForTests();
  process.env.EMMA_BRIDGE_SECRET = "test-bridge-secret";
});

async function claimedRequest() {
  await enqueueEmmaRequest({
    conversationId: "conv-1",
    requestedBy: "teddy@example.com",
    prompt: "long research task",
    scope: "report",
    context: { source: "admin", messages: [] },
    idempotencyKey: "emma:conv-1:msg-1",
  });
  const claimed = await claimNextEmmaRequest();
  if (!claimed) throw new Error("expected a claim");
  return claimed;
}

describe("emma bridge heartbeat", () => {
  it("extends the lease by a full lease window from now for a valid claim", async () => {
    const claimed = await claimedRequest();
    // Simulate work that has already burned most of the initial lease.
    const agedLease = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    store[0]!.claim_expires_at = agedLease;

    const before = Date.now();
    const result = await extendEmmaClaim({
      requestId: claimed.request.id,
      claimToken: claimed.claimToken,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const extendedMs = new Date(result.request.claimExpiresAt ?? "").getTime();
    expect(extendedMs).toBeGreaterThanOrEqual(before + EMMA_BRIDGE_CLAIM_LEASE_MS);
    expect(extendedMs).toBeLessThan(before + EMMA_BRIDGE_CLAIM_LEASE_MS + 5000);
    expect(store[0]!.claim_expires_at).toBe(result.request.claimExpiresAt);
  });

  it("rejects a bad claim token and leaves the lease untouched", async () => {
    const claimed = await claimedRequest();
    const leaseBefore = store[0]!.claim_expires_at;
    const result = await extendEmmaClaim({
      requestId: claimed.request.id,
      claimToken: "wrong-token",
    });
    expect(result).toEqual({ ok: false, reason: "bad_claim_token" });
    expect(store[0]!.claim_expires_at).toBe(leaseBefore);
  });

  it("rejects unknown, non-claimed, and expired-lease requests", async () => {
    const claimed = await claimedRequest();

    expect(
      await extendEmmaClaim({ requestId: "no-such-id", claimToken: "x" }),
    ).toEqual({ ok: false, reason: "not_found" });

    const expiredLease = new Date(Date.now() - 1000).toISOString();
    store[0]!.claim_expires_at = expiredLease;
    expect(
      await extendEmmaClaim({
        requestId: claimed.request.id,
        claimToken: claimed.claimToken,
      }),
    ).toEqual({ ok: false, reason: "lease_expired" });
    expect(store[0]!.claim_expires_at).toBe(expiredLease);

    // Completed requests keep their token hash but are no longer claimed.
    store[0]!.claim_expires_at = new Date(Date.now() + 60_000).toISOString();
    const done = await completeEmmaRequest({
      requestId: claimed.request.id,
      claimToken: claimed.claimToken,
      resultText: "finished",
    });
    expect(done.ok).toBe(true);
    expect(
      await extendEmmaClaim({
        requestId: claimed.request.id,
        claimToken: claimed.claimToken,
      }),
    ).toEqual({ ok: false, reason: "not_claimed" });
  });

  it("HTTP handler extends on valid HMAC and does not extend on auth failure", async () => {
    const claimed = await claimedRequest();
    const agedLease = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    store[0]!.claim_expires_at = agedLease;
    const rawBody = JSON.stringify({
      request_id: claimed.request.id,
      claim_token: claimed.claimToken,
    });
    const timestamp = String(Date.now());

    const badSignature = await signEmmaBridgeRequest(
      "wrong-secret",
      timestamp,
      rawBody,
    );
    const denied = await handleEmmaHeartbeat(
      new Request("https://example.com/api/emma-bridge/heartbeat", {
        method: "POST",
        headers: {
          "x-emma-timestamp": timestamp,
          "x-emma-signature": badSignature,
        },
        body: rawBody,
      }),
    );
    expect(denied.status).toBe(401);
    expect(store[0]!.claim_expires_at).toBe(agedLease);

    const signature = await signEmmaBridgeRequest(
      "test-bridge-secret",
      timestamp,
      rawBody,
    );
    const response = await handleEmmaHeartbeat(
      new Request("https://example.com/api/emma-bridge/heartbeat", {
        method: "POST",
        headers: {
          "x-emma-timestamp": timestamp,
          "x-emma-signature": signature,
        },
        body: rawBody,
      }),
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      claim_expires_at: string;
    };
    expect(payload.ok).toBe(true);
    expect(new Date(payload.claim_expires_at).getTime()).toBeGreaterThan(
      Date.now() + EMMA_BRIDGE_CLAIM_LEASE_MS - 5000,
    );
  });
});

describe("emma bridge client signing compatibility", () => {
  it("client signRequest matches the server HMAC and verifies", async () => {
    const timestamp = String(Date.now());
    const rawBody = JSON.stringify({ request_id: "r1", claim_token: "t1" });
    const clientSignature = signRequest("test-bridge-secret", timestamp, rawBody);
    expect(clientSignature).toBe(
      await signEmmaBridgeRequest("test-bridge-secret", timestamp, rawBody),
    );
    expect(
      await verifyEmmaBridgeRequest({
        timestamp,
        signature: clientSignature,
        rawBody,
      }),
    ).toEqual({ ok: true });
  });
});
