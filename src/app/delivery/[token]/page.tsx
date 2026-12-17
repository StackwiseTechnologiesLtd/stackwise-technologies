import { notFound, redirect } from "next/navigation";
import { DeliveryPortalGate } from "@/components/delivery/DeliveryPortalGate";
import { DeliveryPortalView } from "@/components/delivery/DeliveryPortalView";
import { verifyDeliveryPortalAccessCode } from "@/lib/agency/delivery-portal-otp";
import { getDeliveryPortalSession } from "@/lib/agency/delivery-portal-session";
import { maskInviteEmail } from "@/lib/agency/mask-invite-email";
import {
  peekDeliveryPortalInvite,
  resolveDeliveryPortalForVerifiedViewer,
} from "@/lib/agency/portal-invites";
import { hashDeliveryPortalToken } from "@/lib/agency/portal-token";

export default async function DeliveryPortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const peek = await peekDeliveryPortalInvite(token);

  if (peek.status !== "ok") {
    if (peek.status === "invalid") notFound();
    return (
      <div className="rounded-xl border border-line bg-panel p-8 text-center">
        <h1 className="text-lg font-semibold">This link is no longer active</h1>
        <p className="mt-2 text-sm text-muted">
          {peek.status === "expired"
            ? "The invite has expired. Ask Stackwise for a new delivery status link."
            : "Access was revoked. Contact your Stackwise project lead for an updated link."}
        </p>
      </div>
    );
  }

  const inviteEmail = peek.invite.email;

  const session = await getDeliveryPortalSession();
  const tokenHash = hashDeliveryPortalToken(token);
  const sessionOk =
    session?.tokenHash === tokenHash &&
    session.email.toLowerCase() === inviteEmail.toLowerCase();

  const codeFromLink = query.code?.trim();
  if (codeFromLink && !sessionOk) {
    const verified = await verifyDeliveryPortalAccessCode(token, codeFromLink);
    if (verified) redirect(`/delivery/${token}`);
  } else if (codeFromLink && sessionOk) {
    redirect(`/delivery/${token}`);
  }

  if (!sessionOk) {
    return (
      <DeliveryPortalGate
        target={{ kind: "token", token }}
        initialCode={codeFromLink}
        maskedInviteEmail={maskInviteEmail(inviteEmail)}
      />
    );
  }

  const result = await resolveDeliveryPortalForVerifiedViewer(token, session.email);
  if (result === "invalid" || result === "expired" || result === "revoked") notFound();

  const updatedLabel = new Date(result.project.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return <DeliveryPortalView detail={result} updatedLabel={updatedLabel} />;
}