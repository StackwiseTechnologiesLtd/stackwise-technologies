import { NextResponse } from "next/server";
import {
  getMilestoneNotifyContext,
  notifyClientsMilestoneCompleted,
} from "@/lib/agency/notify-milestone-completed";
import { updateProjectMilestone } from "@/lib/agency/projects";
import { getAdminSession } from "@/lib/auth/session";
import { siteOrigin } from "@/lib/growth/connect-routing";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = (await request.json()) as {
    title?: string;
    dueAt?: string | null;
    completed?: boolean;
  };

  try {
    const before = await getMilestoneNotifyContext(id);
  const markingComplete = body.completed === true && before && !before.wasCompleted;

    const milestone = await updateProjectMilestone(id, body);
    if (!milestone) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (markingComplete && before) {
      void notifyClientsMilestoneCompleted({
        projectId: before.projectId,
        milestoneTitle: before.title,
        siteOrigin: siteOrigin(request),
      }).catch((error) => {
        console.error("[delivery-portal] milestone notify failed", error);
      });
    }

    return NextResponse.json({ milestone });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}