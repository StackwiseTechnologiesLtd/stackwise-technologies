import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  listIntegrationCredentials,
  upsertIntegrationCredential,
  type IntegrationCredentialKind,
  type IntegrationCredentialPayload,
} from "@/lib/integrations/credentials/credentials";

export const dynamic = "force-dynamic";

const KINDS: IntegrationCredentialKind[] = [
  "api_key",
  "oauth",
  "session_cookie",
  "basic",
  "custom",
];

/** Metadata + expiry status only; secrets are never returned. */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const credentials = await listIntegrationCredentials();
    return NextResponse.json({ credentials });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Credentials list failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function payloadFor(
  kind: IntegrationCredentialKind,
  body: Record<string, unknown>,
): IntegrationCredentialPayload | null {
  const secret = typeof body.secret === "string" ? body.secret.trim() : "";
  switch (kind) {
    case "api_key":
      return secret ? { apiKey: secret } : null;
    case "oauth": {
      const refreshToken =
        typeof body.refreshToken === "string" && body.refreshToken.trim()
          ? body.refreshToken.trim()
          : undefined;
      return secret ? { accessToken: secret, refreshToken } : null;
    }
    case "session_cookie": {
      const userAgent =
        typeof body.userAgent === "string" && body.userAgent.trim()
          ? body.userAgent.trim()
          : undefined;
      return secret ? { cookies: secret, userAgent } : null;
    }
    case "basic": {
      const username =
        typeof body.username === "string" ? body.username.trim() : "";
      return username && secret ? { username, password: secret } : null;
    }
    case "custom": {
      if (!secret) return null;
      try {
        const parsed = JSON.parse(secret) as unknown;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return null;
        }
        return parsed as Record<string, string>;
      } catch {
        return null;
      }
    }
  }
}

/** Create or replace a credential. Secret is write-only. */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const provider =
    typeof body.provider === "string" ? body.provider.trim() : "";
  const kind = body.kind as IntegrationCredentialKind;
  if (!provider || !KINDS.includes(kind)) {
    return NextResponse.json(
      { error: "provider and a valid kind are required" },
      { status: 400 },
    );
  }
  const payload = payloadFor(kind, body);
  if (!payload) {
    return NextResponse.json(
      { error: "secret is required for this kind" },
      { status: 400 },
    );
  }
  const expiresAt =
    typeof body.expiresAt === "string" && body.expiresAt.trim()
      ? body.expiresAt.trim()
      : null;
  if (expiresAt && Number.isNaN(new Date(expiresAt).getTime())) {
    return NextResponse.json({ error: "expiresAt is invalid" }, { status: 400 });
  }
  try {
    const credential = await upsertIntegrationCredential({
      provider,
      kind,
      label: typeof body.label === "string" ? body.label : undefined,
      payload,
      expiresAt,
      refreshExpiresAt:
        typeof body.refreshExpiresAt === "string" && body.refreshExpiresAt.trim()
          ? body.refreshExpiresAt.trim()
          : null,
      metadata:
        body.metadata && typeof body.metadata === "object"
          ? (body.metadata as Record<string, unknown>)
          : undefined,
    });
    return NextResponse.json({ credential });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Credential save failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
