import { NextResponse } from "next/server";
import {
  emmaBridgeRateLimited,
  verifyEmmaBridgeRequest,
} from "@/lib/ops/emma-bridge/auth";
import { getEmmaPendingFlag } from "@/lib/ops/emma-bridge/pending-flag";
import {
  claimNextEmmaRequest,
  completeEmmaRequest,
  extendEmmaClaim,
  failEmmaRequest,
  EMMA_BRIDGE_MAX_RESULT_CHARS,
} from "@/lib/ops/emma-bridge/repository";

const MAX_BODY_BYTES = 64 * 1024;

function clientKey(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

async function authenticate(
  request: Request,
  rawBody: string,
): Promise<NextResponse | null> {
  if (emmaBridgeRateLimited(clientKey(request))) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }
  const auth = await verifyEmmaBridgeRequest({
    timestamp: request.headers.get("x-emma-timestamp"),
    signature: request.headers.get("x-emma-signature"),
    rawBody,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return null;
}

/**
 * Poll + claim. Idle path: flag check only, zero Neon queries (secret is
 * cached in-isolate). Flag set: claim oldest queued request with a lease.
 */
export async function handleEmmaPending(request: Request): Promise<Response> {
  const rawBody = request.method === "POST" ? await request.text() : "";
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Body too large" }, { status: 413 });
  }
  const denied = await authenticate(request, rawBody);
  if (denied) return denied;

  const pending = await getEmmaPendingFlag();
  if (!pending) {
    return new Response(null, { status: 204 });
  }
  try {
    const claimed = await claimNextEmmaRequest();
    if (!claimed) return new Response(null, { status: 204 });
    const { request: row, claimToken } = claimed;
    return NextResponse.json({
      request_id: row.id,
      conversation_id: row.conversationId,
      requested_by: row.requestedBy,
      prompt: row.prompt,
      scope: row.scope,
      context: row.context,
      claim_token: claimToken,
      claim_expires_at: row.claimExpiresAt,
      expires_at: row.expiresAt,
      created_at: row.createdAt,
    });
  } catch {
    return NextResponse.json(
      { error: "Emma bridge queue unavailable" },
      { status: 503 },
    );
  }
}

type ClaimBody =
  | { response: Response }
  | {
      response: null;
      body: Record<string, unknown>;
      requestId: string;
      claimToken: string;
    };

/** Authenticate, then parse the { request_id, claim_token, ... } body. */
async function readClaimBody(request: Request): Promise<ClaimBody> {
  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return {
      response: NextResponse.json({ error: "Body too large" }, { status: 413 }),
    };
  }
  const denied = await authenticate(request, rawBody);
  if (denied) return { response: denied };

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBody) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return {
      response: NextResponse.json({ error: "Invalid JSON" }, { status: 400 }),
    };
  }
  const requestId = typeof body.request_id === "string" ? body.request_id : "";
  const claimToken = typeof body.claim_token === "string" ? body.claim_token : "";
  if (!requestId || !claimToken) {
    return {
      response: NextResponse.json(
        { error: "request_id and claim_token are required" },
        { status: 400 },
      ),
    };
  }
  return { response: null, body, requestId, claimToken };
}

async function handleCompleteOrFail(
  request: Request,
  kind: "complete" | "fail",
): Promise<Response> {
  const claim = await readClaimBody(request);
  if (claim.response) return claim.response;
  const { body, requestId, claimToken } = claim;

  try {
    if (kind === "complete") {
      const resultText =
        typeof body.result_text === "string" ? body.result_text : "";
      if (!resultText.trim()) {
        return NextResponse.json({ error: "result_text is required" }, { status: 400 });
      }
      if (resultText.length > EMMA_BRIDGE_MAX_RESULT_CHARS) {
        return NextResponse.json(
          {
            error: `result_text over ${EMMA_BRIDGE_MAX_RESULT_CHARS} chars: summarise and link the full artefact`,
          },
          { status: 413 },
        );
      }
      const result = await completeEmmaRequest({ requestId, claimToken, resultText });
      return completeResponse(result);
    }
    const errorText = typeof body.error_text === "string" ? body.error_text : "";
    if (!errorText.trim()) {
      return NextResponse.json({ error: "error_text is required" }, { status: 400 });
    }
    const result = await failEmmaRequest({ requestId, claimToken, errorText });
    return completeResponse(result);
  } catch {
    return NextResponse.json(
      { error: "Emma bridge queue unavailable" },
      { status: 503 },
    );
  }
}

function completeResponse(
  result: Awaited<ReturnType<typeof completeEmmaRequest>>,
): Response {
  if (result.ok) {
    return NextResponse.json({
      ok: true,
      status: result.request.status,
      duplicate: result.duplicate,
      result_message_id: result.request.resultMessageId,
    });
  }
  const status =
    result.reason === "not_found"
      ? 404
      : result.reason === "bad_claim_token"
        ? 403
        : result.reason === "result_too_long"
          ? 413
          : 409;
  return NextResponse.json({ error: result.reason }, { status });
}

/** Heartbeat: extend the claim lease for long-running work. */
export async function handleEmmaHeartbeat(request: Request): Promise<Response> {
  const claim = await readClaimBody(request);
  if (claim.response) return claim.response;
  try {
    const result = await extendEmmaClaim({
      requestId: claim.requestId,
      claimToken: claim.claimToken,
    });
    if (result.ok) {
      return NextResponse.json({
        ok: true,
        claim_expires_at: result.request.claimExpiresAt,
      });
    }
    const status =
      result.reason === "not_found"
        ? 404
        : result.reason === "bad_claim_token"
          ? 403
          : 409;
    return NextResponse.json({ error: result.reason }, { status });
  } catch {
    return NextResponse.json(
      { error: "Emma bridge queue unavailable" },
      { status: 503 },
    );
  }
}

export function handleEmmaComplete(request: Request): Promise<Response> {
  return handleCompleteOrFail(request, "complete");
}

export function handleEmmaFail(request: Request): Promise<Response> {
  return handleCompleteOrFail(request, "fail");
}
