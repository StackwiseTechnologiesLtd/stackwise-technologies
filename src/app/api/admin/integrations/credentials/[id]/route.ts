import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { revokeIntegrationCredential } from "@/lib/integrations/credentials/credentials";

export const dynamic = "force-dynamic";

/** Revoke a credential (row kept for audit, status flipped). */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  try {
    const revoked = await revokeIntegrationCredential(id);
    if (!revoked) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Credential revoke failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
