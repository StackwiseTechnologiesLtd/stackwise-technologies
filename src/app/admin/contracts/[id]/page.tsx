import { ContractRecord } from "@/components/admin/ContractRecord";
import { getAdminSession } from "@/lib/auth/session";
import { contractClientUrl } from "@/lib/contracts/urls";
import { getContractEngagementById, listContractEngagements } from "@/lib/db/contracts";
import { listPaymentLinksForEngagement } from "@/lib/db/payment-links";
import { notFound, redirect } from "next/navigation";

export default async function AdminContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { id } = await params;
  const engagement = await getContractEngagementById(id);
  if (!engagement) notFound();

  const [paymentLinks, engagements] = await Promise.all([
    listPaymentLinksForEngagement(engagement.id),
    listContractEngagements(),
  ]);
  const index = engagements.findIndex((item) => item.id === engagement.id);
  const previous = index > 0 ? engagements[index - 1] : null;
  const next = index >= 0 && index < engagements.length - 1 ? engagements[index + 1] : null;

  return (
    <ContractRecord
      key={engagement.id}
      engagement={engagement}
      paymentLinks={paymentLinks}
      clientUrl={contractClientUrl(engagement)}
      previous={previous ? { id: previous.id, reference: previous.reference } : null}
      next={next ? { id: next.id, reference: next.reference } : null}
    />
  );
}
