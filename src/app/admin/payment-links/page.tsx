import { redirect } from "next/navigation";
import { InvoicesWorkspace } from "@/components/admin/InvoicesWorkspace";
import { loadInvoiceBoard } from "@/lib/admin/invoice-board";
import { getAdminSession } from "@/lib/auth/session";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export default async function PaymentLinksPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const board = await loadInvoiceBoard();

  return (
    <InvoicesWorkspace
      liveLinks={board.liveLinks}
      testLinks={board.testLinks}
      showTest={board.showTest}
      agreements={board.agreements}
      cardProcessor={board.cardProcessor}
      paystackCurrencies={board.paystackCurrencies}
      siteUrl={siteUrl()}
    />
  );
}
