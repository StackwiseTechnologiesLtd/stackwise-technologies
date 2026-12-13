import { notFound } from "next/navigation";
import { resolveDeliveryPortalToken } from "@/lib/agency/portal-invites";
import { DeliveryPortalView } from "@/components/delivery/DeliveryPortalView";

export default async function DeliveryPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await resolveDeliveryPortalToken(token);

  if (result === "invalid") notFound();

  if (result === "expired" || result === "revoked") {
    return (
      <div className="rounded-xl border border-line bg-panel p-8 text-center">
        <h1 className="text-lg font-semibold">This link is no longer active</h1>
        <p className="mt-2 text-sm text-muted">
          {result === "expired"
            ? "The invite has expired. Ask Stackwise for a new delivery status link."
            : "Access was revoked. Contact your Stackwise project lead for an updated link."}
        </p>
      </div>
    );
  }

  const updatedLabel = new Date(result.project.updatedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return <DeliveryPortalView detail={result} updatedLabel={updatedLabel} />;
}