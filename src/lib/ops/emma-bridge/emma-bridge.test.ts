import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const store: Row[] = [];
const appended: Row[] = [];
let sqlCalls = 0;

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

function fakeSql(strings: TemplateStringsArray, ...values: unknown[]) {
  sqlCalls += 1;
  const text = strings.join("?");
  if (text.includes("COUNT(*)") && text.includes("status = 'queued'")) {
    const n = store.filter(
      (row) =>
        row.status === "queued" &&
        new Date(String(row.expires_at)).getTime() > Date.now(),
    ).length;
    return Promise.resolve([{ n }]);
  }
  if (text.includes("COUNT(*)") && text.includes("conversation_id")) {
    const [conversationId] = values;
    const n = store.filter(
      (row) =>
        row.conversation_id === conversationId &&
        (row.status === "queued" || row.status === "claimed"),
    ).length;
    return Promise.resolve([{ n }]);
  }
  if (text.includes("SET status = 'queued'")) {
    for (const row of store) {
      if (
        row.status === "claimed" &&
        row.claim_expires_at &&
        new Date(String(row.claim_expires_at)).getTime() <= Date.now()
      ) {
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
  sqlCalls += 1;
  if (text.includes("WHERE idempotency_key")) {
    return Promise.resolve(
      store.filter((row) => row.idempotency_key === values[0]),
    );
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
    const expired = store.filter(
      (row) =>
        row.status === "queued" &&
        new Date(String(row.expires_at)).getTime() <= Date.now(),
    );
    for (const row of expired) row.status = "expired";
    return Promise.resolve(expired);
  }
  if (text.includes("SET status = 'claimed'")) {
    const [hash, claimExpiresAt] = values;
    const activeClaim = store.some(
      (row) =>
        row.status === "claimed" &&
        row.claim_expires_at &&
        new Date(String(row.claim_expires_at)).getTime() > Date.now(),
    );
    if (activeClaim) return Promise.resolve([]);
    const next = store
      .filter(
        (row) =>
          row.status === "queued" &&
          new Date(String(row.expires_at)).getTime() > Date.now(),
      )
      .sort(
        (a, b) =>
          new Date(String(a.created_at)).getTime() -
          new Date(String(b.created_at)).getTime(),
      )[0];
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
  if (text.includes("SET status = 'failed'")) {
    const [id, errorText] = values;
    const row = store.find((entry) => entry.id === id && entry.status === "claimed");
    if (!row) return Promise.resolve([]);
    row.status = "failed";
    row.error_text = errorText;
    return Promise.resolve([row]);
  }
  if (text.includes("SET status = 'cancelled'")) {
    const row = store.find(
      (entry) => entry.id === values[0] && entry.status === "queued",
    );
    if (!row) return Promise.resolve([]);
    row.status = "cancelled";
    return Promise.resolve([row]);
  }
  if (text.includes("WHERE requested_by") && text.includes("status IN")) {
    return Promise.resolve(
      store.filter(
        (row) =>
          row.requested_by === values[0] &&
          (row.status === "queued" || row.status === "claimed"),
      ),
    );
  }
  if (text.includes("WHERE requested_by")) {
    return Promise.resolve(
      store.filter((row) => row.requested_by === values[0]),
    );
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
  appendMarcMessage: vi.fn(async (input: Row) => {
    const row = { id: `msg-${appended.length + 1}`, ...input };
    appended.push(row);
    return row;
  }),
  findOrCreateAdminConversation: vi.fn(async () => ({
    id: "conv-1",
    title: "Admin chat",
  })),
  getMarcConversationWithMessages: vi.fn(async () => ({
    conversation: { id: "conv-1", title: "Admin chat" },
    messages: [{ role: "user", body: "ask Emma to check burn" }],
  })),
}));
vi.mock("@/lib/integrations/credentials/credentials", () => ({
  getIntegrationCredential: vi.fn(async () => null),
}));

import {
  cancelEmmaRequest,
  claimNextEmmaRequest,
  completeEmmaRequest,
  enqueueEmmaRequest,
  expireEmmaRequests,
  failEmmaRequest,
  listEmmaRequests,
} from "@/lib/ops/emma-bridge/repository";
import {
  setEmmaPendingFlagBackendForTests,
} from "@/lib/ops/emma-bridge/pending-flag";
import {
  clearEmmaBridgeSecretCacheForTests,
  signEmmaBridgeRequest,
  verifyEmmaBridgeRequest,
} from "@/lib/ops/emma-bridge/auth";
import { handleEmmaPending } from "@/lib/ops/emma-bridge/http";
import { askEmmaAction } from "@/lib/ops/marc-pieces/community/emma-bridge/actions/ask-emma";
import { emmaStatusAction } from "@/lib/ops/marc-pieces/community/emma-bridge/actions/emma-status";
import { classifyMarcIntent } from "@/lib/ops/slack-intent";

let flag = false;

beforeEach(() => {
  store.length = 0;
  appended.length = 0;
  sqlCalls = 0;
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

const enqueueInput = {
  conversationId: "conv-1",
  requestedBy: "teddy@example.com",
  prompt: "check the Neon burn",
  scope: "report" as const,
  context: { source: "admin", messages: [] },
  idempotencyKey: "emma:conv-1:msg-1",
};

describe("emma bridge repository", () => {
  it("enqueues idempotently, claims once, completes and posts Emma message", async () => {
    const first = await enqueueEmmaRequest(enqueueInput);
    expect(first.ok && first.duplicate).toBe(false);
    expect(flag).toBe(true);
    const again = await enqueueEmmaRequest(enqueueInput);
    expect(again.ok && again.duplicate).toBe(true);
    expect(store).toHaveLength(1);

    const claimed = await claimNextEmmaRequest();
    expect(claimed?.request.status).toBe("claimed");
    expect(claimed?.claimToken).toBeTruthy();
    // One active claim: second claim gets nothing.
    expect(await claimNextEmmaRequest()).toBeNull();

    const bad = await completeEmmaRequest({
      requestId: claimed!.request.id,
      claimToken: "wrong",
      resultText: "done",
    });
    expect(bad).toEqual({ ok: false, reason: "bad_claim_token" });

    const done = await completeEmmaRequest({
      requestId: claimed!.request.id,
      claimToken: claimed!.claimToken,
      resultText: "Burn is near zero.",
    });
    expect(done.ok && done.request.status).toBe("done");
    expect(appended[0]?.role).toBe("emma");
    expect(appended[0]?.source).toBe("emma-bridge");
    expect(String(appended[0]?.body)).toContain("Burn is near zero.");

    const duplicate = await completeEmmaRequest({
      requestId: claimed!.request.id,
      claimToken: claimed!.claimToken,
      resultText: "Burn is near zero.",
    });
    expect(duplicate.ok && duplicate.duplicate).toBe(true);
    expect(appended).toHaveLength(1);
  });

  it("fails, cancels queued, lists, and expires stale queued requests", async () => {
    await enqueueEmmaRequest(enqueueInput);
    const claimed = await claimNextEmmaRequest();
    const failed = await failEmmaRequest({
      requestId: claimed!.request.id,
      claimToken: claimed!.claimToken,
      errorText: "Neon down",
    });
    expect(failed.ok && failed.request.status).toBe("failed");

    await enqueueEmmaRequest({ ...enqueueInput, idempotencyKey: "k2" });
    const cancelled = await cancelEmmaRequest({
      requestedBy: "teddy@example.com",
    });
    expect(cancelled.ok && cancelled.request.status).toBe("cancelled");

    await enqueueEmmaRequest({ ...enqueueInput, idempotencyKey: "k3" });
    store[store.length - 1]!.expires_at = new Date(Date.now() - 1000).toISOString();
    const expired = await expireEmmaRequests();
    expect(expired).toHaveLength(1);
    expect(expired[0]?.status).toBe("expired");

    const listed = await listEmmaRequests({ requestedBy: "teddy@example.com" });
    expect(listed.length).toBe(3);
  });

  it("enforces the per-conversation queue cap", async () => {
    for (let i = 0; i < 5; i++) {
      const result = await enqueueEmmaRequest({
        ...enqueueInput,
        idempotencyKey: `cap-${i}`,
      });
      expect(result.ok).toBe(true);
    }
    const sixth = await enqueueEmmaRequest({
      ...enqueueInput,
      idempotencyKey: "cap-6",
    });
    expect(sixth).toEqual({ ok: false, reason: "queue_full" });
  });
});

describe("emma bridge auth + idle poll", () => {
  it("accepts a valid HMAC and rejects bad signature and stale timestamp", async () => {
    const timestamp = String(Date.now());
    const signature = await signEmmaBridgeRequest(
      "test-bridge-secret",
      timestamp,
      "",
    );
    expect(
      await verifyEmmaBridgeRequest({ timestamp, signature, rawBody: "" }),
    ).toEqual({ ok: true });
    expect(
      (
        await verifyEmmaBridgeRequest({
          timestamp,
          signature: "0".repeat(64),
          rawBody: "",
        })
      ).ok,
    ).toBe(false);
    const stale = String(Date.now() - 10 * 60 * 1000);
    const staleSignature = await signEmmaBridgeRequest(
      "test-bridge-secret",
      stale,
      "",
    );
    expect(
      (
        await verifyEmmaBridgeRequest({
          timestamp: stale,
          signature: staleSignature,
          rawBody: "",
        })
      ).ok,
    ).toBe(false);
  });

  it("idle pending returns 204 without querying the DB", async () => {
    const timestamp = String(Date.now());
    const signature = await signEmmaBridgeRequest(
      "test-bridge-secret",
      timestamp,
      "",
    );
    const response = await handleEmmaPending(
      new Request("https://example.com/api/emma-bridge/pending", {
        headers: {
          "x-emma-timestamp": timestamp,
          "x-emma-signature": signature,
        },
      }),
    );
    expect(response.status).toBe(204);
    expect(sqlCalls).toBe(0);
  });
});

describe("emma bridge piece + classifier", () => {
  it("classifies ask/status/cancel phrases", () => {
    expect(classifyMarcIntent("ask Emma to check the burn")).toEqual({
      type: "ask_emma",
      prompt: "check the burn",
      scope: "report",
    });
    expect(classifyMarcIntent("Emma status")).toEqual({
      type: "emma_status",
      action: "status",
      requestId: null,
    });
    expect(classifyMarcIntent("cancel that Emma request")).toEqual({
      type: "emma_status",
      action: "cancel",
      requestId: null,
    });
  });

  it("acks honestly and refuses Slack enqueue", async () => {
    const slack = await askEmmaAction.run({
      intent: { type: "ask_emma", prompt: "check burn", scope: "report" },
      text: "ask Emma to check burn",
      pendingQuestion: null,
      approvalVia: "slack",
    });
    expect(slack.text).toContain("admin chat");

    const ack = await askEmmaAction.run({
      intent: { type: "ask_emma", prompt: "check burn", scope: "report" },
      text: "ask Emma to check burn",
      pendingQuestion: null,
      approvalVia: "admin",
      conversationId: "conv-1",
      adminEmail: "teddy@example.com",
      userMessageId: "msg-9",
    });
    expect(ack.text).toContain("Sent to Emma (report-only)");
    expect(store).toHaveLength(1);

    const status = await emmaStatusAction.run({
      intent: { type: "emma_status", action: "status", requestId: null },
      text: "Emma status",
      pendingQuestion: null,
      approvalVia: "admin",
      adminEmail: "teddy@example.com",
    });
    expect(status.text).toContain("queued");
    expect(status.text).toContain("check burn");
  });
});
