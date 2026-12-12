import { redirect } from "next/navigation";
import { InvoicesWorkspace } from "@/components/admin/InvoicesWorkspace";
import { loadInvoiceBoard } from "@/lib/admin/invoice-board";
import { getAdminSession } from "@/lib/auth/session";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function parseBucket(value: string | undefined): "all" | "draft" | "sent" | "paid" | "closed" {
  if (value === "draft" || value === "sent" || value === "paid" || value === "closed") return value;
  return "all";
}

export default async function PaymentLinksPage({
  searchParams,
}: {
  searchParams: Promise<{ bucket?: string; stale?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const query = await searchParams;
  const initialBucket = parseBucket(query.bucket);
  const staleRaw = query.stale ? Number.parseInt(query.stale, 10) : undefined;
  const staleMinDays =
    staleRaw != null && Number.isFinite(staleRaw) && staleRaw > 0 ? staleRaw : undefined;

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
      initialBucket={initialBucket}
      staleMinDays={staleMinDays}
    />
  );
}
