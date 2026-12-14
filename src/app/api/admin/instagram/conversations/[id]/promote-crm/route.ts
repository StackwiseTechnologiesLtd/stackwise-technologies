import { NextResponse } from "next/server";
import {
  isInstagramApiError,
  requireAccountScope,
  requireInstagramApiAccess,
} from "@/lib/instagram/api-auth";
import { promoteInstagramConversationToCrm } from "@/lib/instagram/growth-bridge";
import { getInstagramConversation } from "@/lib/instagram/inbox-repository";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const ctx = await requireInstagramApiAccess();
  if (isInstagramApiError(ctx)) return ctx;
  const { id } = await context.params;

  try {
    const conversation = await getInstagramConversation(id);
    if (!conversation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const denied = requireAccountScope(ctx.access, conversation.accountId);
    if (denied) return denied;

    const result = await promoteInstagramConversationToCrm(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Promote failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}