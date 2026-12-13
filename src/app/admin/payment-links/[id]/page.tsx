import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { InvoicesWorkspace } from "@/components/admin/InvoicesWorkspace";
import { GatewayPaymentSummary } from "@/components/admin/GatewayPaymentSummary";
import { ManualPaymentSummary } from "@/components/admin/ManualPaymentSummary";
import { PaymentAuditLog } from "@/components/admin/PaymentAuditLog";
import { RecordManualPaymentForm } from "@/components/admin/RecordManualPaymentForm";
import { ResendReceiptButton } from "@/components/admin/ResendReceiptButton";
import { SendLinkButton } from "@/components/admin/SendLinkButton";
import { loadInvoiceBoard } from "@/lib/admin/invoice-board";
import { getAdminSession } from "@/lib/auth/session";
import { getPaymentLinkById } from "@/lib/db/payment-links";
import { canAccessReceipt } from "@/lib/payments/receipt-access";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export default async function PaymentLinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const { id } = await params;
  const [link, board] = await Promise.all([getPaymentLinkById(id), loadInvoiceBoard()]);
  if (!link) notFound();

  return (
    <InvoicesWorkspace
      liveLinks={board.liveLinks}
      testLinks={board.testLinks}
      showTest={board.showTest}
      agreements={board.agreements}
      cardProcessor={board.cardProcessor}
      paystackCurrencies={board.paystackCurrencies}
      selectedId={link.id}
      siteUrl={siteUrl()}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {canAccessReceipt(link) ? (
            <>
              <Link href={`/pay/${link.slug}/receipt`} className={`text-sm ${ADMIN_BTN_SECONDARY}`}>
                View receipt
              </Link>
              <ResendReceiptButton id={link.id} />
            </>
          ) : link.status !== "PAID" && link.status !== "CANCELLED" ? (
            <SendLinkButton id={link.id} status={link.status} />
          ) : null}
        </div>
        <GatewayPaymentSummary link={link} />
        <ManualPaymentSummary link={link} />
        <RecordManualPaymentForm link={link} />
        <PaymentAuditLog paymentLinkId={link.id} />
      </div>
    </InvoicesWorkspace>
  );
}
