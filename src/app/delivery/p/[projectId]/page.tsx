import { notFound, redirect } from "next/navigation";
import { DeliveryPortalGate } from "@/components/delivery/DeliveryPortalGate";
import { DeliveryPortalView } from "@/components/delivery/DeliveryPortalView";
import { verifyDeliveryPortalProjectAccessCode } from "@/lib/agency/delivery-portal-otp";
import { getDeliveryPortalSession } from "@/lib/agency/delivery-portal-session";
import {
  peekDeliveryPortalProject,
  resolveDeliveryPortalForProjectViewer,
} from "@/lib/agency/portal-invites";

export default async function DeliveryPortalByProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { projectId } = await params;
  const query = await searchParams;
  const peek = await peekDeliveryPortalProject(projectId);
  if (peek.status !== "ok") notFound();

  const session = await getDeliveryPortalSession();
  const sessionOk =
    session?.projectId === projectId && Boolean(session.email);

  const codeFromLink = query.code?.trim();
  if (codeFromLink && !sessionOk) {
    const verified = await verifyDeliveryPortalProjectAccessCode(projectId, codeFromLink);
    if (verified) redirect(`/delivery/p/${projectId}`);
  } else if (codeFromLink && sessionOk) {
    redirect(`/delivery/p/${projectId}`);
  }

  if (!sessionOk) {
    return (
      <DeliveryPortalGate
        target={{ kind: "project", projectId }}
        initialCode={codeFromLink}
      />
    );
  }

  const result = await resolveDeliveryPortalForProjectViewer(projectId, session.email);
  if (result === "invalid") notFound();

  const updatedLabel = new Date(result.project.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return <DeliveryPortalView detail={result} updatedLabel={updatedLabel} />;
}