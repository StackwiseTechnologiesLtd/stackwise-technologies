import { NextResponse } from "next/server";
import { ensureProjectFromOpportunity, listAgencyProjectsForAdmin } from "@/lib/agency/projects";
import { agencyProjectStatuses, type AgencyProjectStatus } from "@/lib/agency/types";
import { isPortalApiError, requirePortalScopes } from "@/lib/admin/portal-api-auth";

export async function GET(request: Request) {
  const session = await requirePortalScopes("agency.projects");
  if (isPortalApiError(session)) return session;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const status =
    statusParam && agencyProjectStatuses.includes(statusParam as AgencyProjectStatus)
      ? (statusParam as AgencyProjectStatus)
      : null;
  const mine = searchParams.get("mine") === "1";

  try {
    const projects = await listAgencyProjectsForAdmin({
      status,
      assigneeEmail: mine ? session.email : null,
    });
    return NextResponse.json({ projects });
  } catch (error) {
    const message = error instanceof Error ? error.message : "List failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await requirePortalScopes("agency.projects");
  if (isPortalApiError(session)) return session;

  const body = (await request.json()) as { opportunityId?: string };
  if (!body.opportunityId?.trim()) {
    return NextResponse.json({ error: "opportunityId is required" }, { status: 400 });
  }

  try {
    const detail = await ensureProjectFromOpportunity(body.opportunityId.trim());
    return NextResponse.json(detail);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Create failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}