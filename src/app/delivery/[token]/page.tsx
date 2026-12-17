import { notFound, redirect } from "next/navigation";
import { DeliveryPortalGate } from "@/components/delivery/DeliveryPortalGate";
import { DeliveryPortalView } from "@/components/delivery/DeliveryPortalView";
import { verifyDeliveryPortalAccessCode } from "@/lib/agency/delivery-portal-otp";
import {
  getDeliveryPortalSession,
  verifyDeliveryPortalSessionToken,
} from "@/lib/agency/delivery-portal-session";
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

  if (peek.status === "invalid") notFound();

  if (peek.status === "expired" || peek.status === "revoked") {
    return (
      <motion.div className="rounded-xl border border-line bg-panel p-8 text-center">
        <h1 className="text-lg font-semibold">This link is no longer active</h1>
        <p className="mt-2 text-sm text-muted">
          {peek.status === "expired"
            ? "The invite has expired. Ask Stackwise for a new delivery status link."
            : "Access was revoked. Contact your Stackwise project lead for an updated link."}
        </p>
      </motion.div>
    );
  }

  const code = query.code?.trim();
  if (code) {
    const session = await getDeliveryPortalSession();
    const tokenHash = hashDeliveryPortalToken(token);
    const sessionOk =
      session &&
      session.tokenHash === tokenHash &&
      session.email.toLowerCase() === peek.invite.email.toLowerCase();
    if (!sessionOk) {
      await verifyDeliveryPortalAccessCode(token, code);
    }
    redirect(`/delivery/${token}`);
  }

  const session = await getDeliveryPortalSession();
  const tokenHash = hashDeliveryPortalToken(token);
  const sessionOk =
    session &&
    session.tokenHash === tokenHash &&
    session.email.toLowerCase() === peek.invite.email.toLowerCase();

  if (!sessionOk) {
    return (
      <DeliveryPortalGate
        token={token}
        maskedInviteEmail={maskInviteEmail(peek.invite.email)}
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