import { NextResponse } from "next/server";
import { getAgencyProjectDetail } from "@/lib/agency/projects";
import {
  createDeliveryPortalInvite,
  listDeliveryPortalInvites,
  revokeDeliveryPortalInvite,
} from "@/lib/agency/portal-invites";
import { getAdminSession } from "@/lib/auth/session";
import { sendDeliveryPortalInviteEmail } from "@/lib/emails/delivery-portal";
import { siteOrigin } from "@/lib/growth/connect-routing";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteParams) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const detail = await getAgencyProjectDetail(id);
  if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const invites = await listDeliveryPortalInvites(id);
  return NextResponse.json({
    invites: invites.map((i) => ({
      id: i.id,
      email: i.email,
      expiresAt: i.expiresAt,
      revokedAt: i.revokedAt,
      lastViewedAt: i.lastViewedAt,
      createdAt: i.createdAt,
    })),
  });
}

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const detail = await getAgencyProjectDetail(id);
  if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json()) as { email?: unknown; sendEmail?: unknown };
  const email = typeof body.email === "string" ? body.email : "";
  const sendMail = body.sendEmail !== false;

  try {
    const created = await createDeliveryPortalInvite({
      projectId: id,
      email,
      siteOrigin: siteOrigin(request),
    });

    if (sendMail) {
      await sendDeliveryPortalInviteEmail({
        to: created.invite.email,
        clientName: detail.project.clientName,
        projectTitle: detail.project.title,
        portalUrl: created.portalUrl,
        rawToken: created.rawToken,
      });
    }

    return NextResponse.json({
      invite: {
        id: created.invite.id,
        email: created.invite.email,
        expiresAt: created.invite.expiresAt,
        revokedAt: created.invite.revokedAt,
        lastViewedAt: created.invite.lastViewedAt,
        createdAt: created.invite.createdAt,
      },
      portalUrl: created.portalUrl,
      emailSent: sendMail,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create invite" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const detail = await getAgencyProjectDetail(id);
  if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await request.json()) as { inviteId?: unknown };
  const inviteId = typeof body.inviteId === "string" ? body.inviteId : "";
  if (!inviteId) {
    return NextResponse.json({ error: "inviteId required" }, { status: 400 });
  }

  await revokeDeliveryPortalInvite(inviteId);
  return NextResponse.json({ ok: true });
}