import { redirect } from "next/navigation";
import { InvoicesWorkspace } from "@/components/admin/InvoicesWorkspace";
import { loadInvoiceBoard } from "@/lib/admin/invoice-board";
import type { OpenInvoiceAgeBucket } from "@/lib/admin/invoice-open-aging";
import { getAdminSession } from "@/lib/auth/session";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

function parseBucket(value: string | undefined): "all" | "draft" | "sent" | "paid" | "closed" {
  if (value === "draft" || value === "sent" || value === "paid" || value === "closed") return value;
  return "all";
}

function parseAgeBucket(value: string | undefined): OpenInvoiceAgeBucket | undefined {
  if (value === "0-7" || value === "8-30" || value === "30+") return value;
  return undefined;
}

export default async function PaymentLinksPage({
  searchParams,
}: {
  searchParams: Promise<{ bucket?: string; stale?: string; age?: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const query = await searchParams;
  const ageBucket = parseAgeBucket(query.age);
  const initialBucket =
    ageBucket != null ? "sent" : parseBucket(query.bucket);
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
      ageBucket={ageBucket}
    />
  );
}
