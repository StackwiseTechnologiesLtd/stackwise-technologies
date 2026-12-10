import { getAdminSession } from "@/lib/auth/session";
import { encodeMarcStreamEvent, streamMarcTurn } from "@/lib/ops/marc-stream";
import { handleMarcTurn } from "@/lib/ops/slack-ops";
import type { PendingQuestion } from "@/lib/ops/slack-intent";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function pendingQuestion(value: unknown): PendingQuestion {
  if (value === "approval" || value === "followups") return value;
  return null;
}

function wantsStream(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("application/x-ndjson")) return true;
  return new URL(request.url).searchParams.get("stream") === "1";
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const text =
    body && typeof body === "object" && "text" in body && typeof body.text === "string"
      ? body.text.trim().slice(0, 2000)
      : "";
  if (!text) {
    return NextResponse.json({ error: "Say what you want Marc to do" }, { status: 400 });
  }

  const pending =
    body && typeof body === "object" && "pending" in body ? pendingQuestion(body.pending) : null;
  const context =
    body && typeof body === "object" && "context" in body && typeof body.context === "string"
      ? body.context.trim().slice(0, 1500)
      : "";

  if (wantsStream(request)) {
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of streamMarcTurn({
            text,
            pendingQuestion: pending,
            context: context || undefined,
          })) {
            controller.enqueue(encodeMarcStreamEvent(event));
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : "Marc could not do that";
          controller.enqueue(
            encodeMarcStreamEvent({ type: "error", message }),
          );
        }
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    const reply = await handleMarcTurn({
      text,
      isOperator: true,
      operatorsConfigured: true,
      pendingQuestion: pending,
      context: context || undefined,
    });
    const follow = reply.later ? await reply.later() : null;
    return NextResponse.json({
      text: reply.text,
      asked: follow?.asked ?? reply.asked,
      follow: follow?.text ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Marc could not do that";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
