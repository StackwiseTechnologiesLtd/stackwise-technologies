import { notFound, redirect } from "next/navigation";
import { ApprovalRecord } from "@/components/admin/ApprovalRecord";
import { getAdminSession } from "@/lib/auth/session";
import { getApprovalById, listOperatorApprovals } from "@/lib/ops/approvals";

export const dynamic = "force-dynamic";

export default async function ApprovalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { id } = await params;
  const approvals = await listOperatorApprovals(40);
  const index = approvals.findIndex((row) => row.id === id);
  const approval = index >= 0 ? approvals[index] : await getApprovalById(id);
  if (!approval) notFound();

  return (
    <ApprovalRecord
      approval={approval}
      previousId={index > 0 ? approvals[index - 1].id : null}
      nextId={index >= 0 && index < approvals.length - 1 ? approvals[index + 1].id : null}
    />
  );
}
