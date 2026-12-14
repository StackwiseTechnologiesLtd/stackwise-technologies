import { NextResponse } from "next/server";
import { isPortalApiError, requirePortalScopes } from "@/lib/admin/portal-api-auth";
import {
  getOpportunityDetail,
  updateOpportunityAssignee,
  updateOpportunityStage,
} from "@/lib/crm/repository";
import { normalizeAdminEmail } from "@/lib/otp/identity";
import { pipelineStatuses, type PipelineStatus } from "@/lib/growth/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const session = await requirePortalScopes("pipeline.crm");
  if (isPortalApiError(session)) return session;

  const { id } = await params;
  try {
    const detail = await getOpportunityDetail(id);
    if (!detail) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Load failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: Params) {
  const session = await requirePortalScopes("pipeline.crm");
  if (isPortalApiError(session)) return session;

  const { id } = await params;
  const body = (await request.json()) as {
    stage?: PipelineStatus;
    assigneeEmail?: string | null;
    assignToMe?: boolean;
  };

  try {
    if (body.stage) {
      if (!pipelineStatuses.includes(body.stage)) {
        return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
      }
      const detail = await updateOpportunityStage(id, body.stage, session.email);
      if (!detail) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(detail);
    }

    if (body.assignToMe || body.assigneeEmail !== undefined) {
      const assignee = body.assignToMe
        ? normalizeAdminEmail(session.email)
        : body.assigneeEmail
          ? normalizeAdminEmail(body.assigneeEmail)
          : null;
      const detail = await updateOpportunityAssignee(id, assignee, session.email);
      if (!detail) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(detail);
    }

    return NextResponse.json({ error: "No updates" }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
