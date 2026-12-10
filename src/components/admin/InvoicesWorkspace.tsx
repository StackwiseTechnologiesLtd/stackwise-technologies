"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { InvoiceCreateDialog } from "@/components/admin/InvoiceCreateDialog";
import { SendLinkButton } from "@/components/admin/SendLinkButton";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useToast } from "@/components/ToastProvider";
import { EMAIL, SITE_NAME } from "@/lib/content";
import { formatMoney } from "@/lib/currency";
import { formatDate } from "@/lib/format-datetime";
import type { InvoiceAgreementRef } from "@/lib/admin/invoice-board";
import { formatLinkProcessorLine } from "@/lib/payments/payment-source";
import type { CardProcessor } from "@/lib/payments/processor";
import type { PaymentLink, PaymentLinkStatus } from "@/lib/payments/types";

type Scope = "live" | "test";
type Bucket = "all" | "draft" | "sent" | "paid" | "closed";

const BUCKETS: { id: Bucket; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Drafts" },
  { id: "sent", label: "Sent" },
  { id: "paid", label: "Paid" },
  { id: "closed", label: "Closed" },
];

function invoiceBucket(status: PaymentLinkStatus): Exclude<Bucket, "all"> {
  if (status === "DRAFT") return "draft";
  if (status === "SENT" || status === "PENDING") return "sent";
  if (status === "PAID") return "paid";
  return "closed";
}

function usd(amount: number): string {
  return formatMoney(amount, "USD");
}

function monthKey(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
}

function recentMonthKeys(count: number): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${date.getUTCFullYear()}-${date.getUTCMonth()}`);
  }
  return keys;
}

function sumInMonths(links: PaymentLink[], at: (link: PaymentLink) => number | null): number[] {
  const keys = recentMonthKeys(6);
  const totals = new Map(keys.map((key) => [key, 0]));
  for (const link of links) {
    const stamp = at(link);
    if (stamp == null) continue;
    const key = monthKey(stamp);
    if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + link.amountUsd);
  }
  return keys.map((key) => totals.get(key) ?? 0);
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const width = 72;
  const height = 28;
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width;
      const y = height - (value / max) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-7 w-16 shrink-0 text-muted" aria-hidden>
      <polyline fill="none" stroke="currentColor" strokeWidth="1.5" points={points} />
    </svg>
  );
}

function Metric({
  label,
  value,
  caption,
  series,
}: {
  label: string;
  value: string;
  caption: string;
  series: number[];
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-2 text-2xl font-medium tracking-tight tabular-nums">{value}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">{caption}</p>
      </div>
      <Sparkline values={series} />
    </div>
  );
}

export function InvoicesWorkspace({
  liveLinks,
  testLinks,
  showTest,
  agreements,
  cardProcessor,
  paystackCurrencies,
  selectedId,
  siteUrl,
  children,
}: {
  liveLinks: PaymentLink[];
  testLinks: PaymentLink[];
  showTest: boolean;
  agreements: Record<string, InvoiceAgreementRef>;
  cardProcessor: CardProcessor;
  paystackCurrencies: string[];
  selectedId?: string | null;
  siteUrl: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  const toast = useToast();
  const selectedLive = liveLinks.some((link) => link.id === selectedId);
  const [scope, setScope] = useState<Scope>(selectedId && !selectedLive ? "test" : "live");
  const [bucket, setBucket] = useState<Bucket>("all");
  const [creating, setCreating] = useState(false);

  const links = scope === "test" ? testLinks : liveLinks;
  const selected = [...liveLinks, ...testLinks].find((link) => link.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const tally = { all: links.length, draft: 0, sent: 0, paid: 0, closed: 0 };
    for (const link of links) tally[invoiceBucket(link.status)] += 1;
    return tally;
  }, [links]);

  const filtered = useMemo(
    () => (bucket === "all" ? links : links.filter((link) => invoiceBucket(link.status) === bucket)),
    [bucket, links],
  );

  const open = links.filter((link) => link.status === "SENT" || link.status === "PENDING");
  const paid = links.filter((link) => link.status === "PAID");
  const drafts = links.filter((link) => link.status === "DRAFT");
  const now = new Date();
  const paidThisMonth = paid.filter((link) => {
    if (!link.paidAt) return false;
    const paidAt = new Date(link.paidAt);
    return paidAt.getUTCFullYear() === now.getUTCFullYear() && paidAt.getUTCMonth() === now.getUTCMonth();
  });

  const openTotal = open.reduce((sum, link) => sum + link.amountUsd, 0);
  const monthTotal = paidThisMonth.reduce((sum, link) => sum + link.amountUsd, 0);
  const paidTotal = paid.reduce((sum, link) => sum + link.amountUsd, 0);
  const draftTotal = drafts.reduce((sum, link) => sum + link.amountUsd, 0);

  async function copyLink(link: PaymentLink) {
    try {
      await navigator.clipboard.writeText(`${siteUrl}/pay/${link.slug}`);
      toast.success("Payment link copied.");
    } catch {
      toast.error("Could not copy the payment link.");
    }
  }

  const table = (
    <AdminDataTable
      rows={filtered}
      rowKey={(link) => link.id}
      pageSize={selected ? 8 : 25}
      minWidth={selected ? "20rem" : "64rem"}
      defaultOrderBy="issued"
      defaultOrder="desc"
      searchPlaceholder="Search invoices"
      searchText={(link) => {
        const agreement = link.contractEngagementId ? agreements[link.contractEngagementId] : null;
        return `${link.invoiceNumber} ${link.customerName} ${link.customerEmail} ${agreement?.reference ?? ""}`;
      }}
      empty={links.length === 0 ? "No payment links yet." : "No invoices in this view."}
      onRowClick={(link) => router.push(`/admin/payment-links/${link.id}`)}
      isRowSelected={(link) => link.id === selectedId}
      toolbar={
        showTest ? (
          <div className="flex rounded-lg border border-[var(--admin-border)] p-0.5 text-xs">
            <button
              type="button"
              className={`rounded-md px-2 py-1 ${scope === "live" ? "bg-[var(--admin-nav-active)]" : "text-muted"}`}
              onClick={() => setScope("live")}
            >
              Live
            </button>
            <button
              type="button"
              className={`rounded-md px-2 py-1 ${scope === "test" ? "bg-[var(--admin-nav-active)]" : "text-muted"}`}
              onClick={() => setScope("test")}
            >
              Test
            </button>
          </div>
        ) : null
      }
      columns={[
        {
          id: "invoice",
          label: "Invoice",
          sortValue: (link) => link.invoiceNumber,
          render: (link) => <span className="font-mono text-xs">{link.invoiceNumber}</span>,
        },
        {
          id: "customer",
          label: "Customer",
          sortValue: (link) => link.customerName,
          render: (link) => (
            <span className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-white/10 text-[10px] font-medium">
                {link.customerName.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <span className="truncate">{link.customerName}</span>
            </span>
          ),
        },
        {
          id: "amount",
          label: "Amount",
          sortValue: (link) => link.amountUsd,
          render: (link) => <span className="tabular-nums whitespace-nowrap">{usd(link.amountUsd)}</span>,
        },
        ...(selected
          ? []
          : [
              {
                id: "status",
                label: "Status",
                sortValue: (link: PaymentLink) => link.status,
                render: (link: PaymentLink) => <StatusBadge status={link.status} />,
              },
              {
                id: "issued",
                label: "Issued",
                sortValue: (link: PaymentLink) => link.sentAt ?? link.createdAt,
                className: "text-muted",
                render: (link: PaymentLink) => formatDate(link.sentAt ?? link.createdAt),
              },
              {
                id: "paid",
                label: "Paid",
                sortValue: (link: PaymentLink) => link.paidAt ?? 0,
                className: "text-muted",
                render: (link: PaymentLink) => (link.paidAt ? formatDate(link.paidAt) : "—"),
              },
              {
                id: "agreement",
                label: "Agreement",
                sortValue: (link: PaymentLink) =>
                  (link.contractEngagementId && agreements[link.contractEngagementId]?.reference) || "",
                render: (link: PaymentLink) => {
                  const agreement = link.contractEngagementId
                    ? agreements[link.contractEngagementId]
                    : null;
                  return agreement ? (
                    <span className="font-mono text-xs">{agreement.reference}</span>
                  ) : (
                    <span className="text-muted">—</span>
                  );
                },
              },
              {
                id: "method",
                label: "Method",
                sortValue: (link: PaymentLink) => formatLinkProcessorLine(link, cardProcessor),
                className: "text-muted",
                render: (link: PaymentLink) => formatLinkProcessorLine(link, cardProcessor),
              },
            ]),
      ]}
    />
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-medium">Invoices</h1>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex h-8 items-center rounded-lg bg-[var(--accent)] px-3 text-xs font-medium text-white"
        >
          New invoice
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1" role="tablist">
        {BUCKETS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={bucket === item.id}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm ${
              bucket === item.id
                ? "bg-[var(--admin-nav-active)] text-foreground"
                : "text-muted hover:text-foreground"
            }`}
            onClick={() => setBucket(item.id)}
          >
            {item.label}
            <span className="text-xs text-muted">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {!selected ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Outstanding"
            value={usd(openTotal)}
            caption={`${open.length} ${open.length === 1 ? "invoice" : "invoices"} waiting for payment`}
            series={sumInMonths(open, (link) => link.sentAt ?? link.createdAt)}
          />
          <Metric
            label="Collected this month"
            value={usd(monthTotal)}
            caption={`${paidThisMonth.length} paid this month`}
            series={sumInMonths(paid, (link) => link.paidAt)}
          />
          <Metric
            label="Collected"
            value={usd(paidTotal)}
            caption={`${paid.length} paid in total`}
            series={sumInMonths(paid, (link) => link.paidAt)}
          />
          <Metric
            label="Drafts"
            value={usd(draftTotal)}
            caption={`${drafts.length} not sent yet`}
            series={sumInMonths(drafts, (link) => link.createdAt)}
          />
        </div>
      ) : null}

      <div className={selected ? "mt-4 grid items-start gap-4 xl:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.1fr)_280px]" : "mt-4"}>
        <div className="min-w-0">{table}</div>
        {selected ? (
          <>
            <div className="min-w-0 space-y-4">
              <InvoiceCard link={selected} agreement={selected.contractEngagementId ? agreements[selected.contractEngagementId] : null} />
              {children}
            </div>
            <InvoiceRail
              link={selected}
              agreement={selected.contractEngagementId ? agreements[selected.contractEngagementId] : null}
              cardProcessor={cardProcessor}
              onCopy={() => void copyLink(selected)}
            />
          </>
        ) : null}
      </div>
      {creating ? (
        <InvoiceCreateDialog
          agreements={agreements}
          links={[...liveLinks, ...testLinks]}
          cardProcessor={cardProcessor}
          paystackCurrencies={paystackCurrencies}
          onClose={() => setCreating(false)}
        />
      ) : null}
    </div>
  );
}

function InvoiceCard({
  link,
  agreement,
}: {
  link: PaymentLink;
  agreement: InvoiceAgreementRef | null;
}) {
  const paid = link.status === "PAID";
  return (
    <article className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium">Invoice</h2>
          <p className="mt-1 text-xs text-muted">{link.invoiceNumber}</p>
        </div>
        <StatusBadge status={link.status} />
      </div>
      <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted">From</p>
          <p className="mt-1">{SITE_NAME}</p>
          <p className="text-xs text-muted">{EMAIL}</p>
        </div>
        <div>
          <p className="text-xs text-muted">To</p>
          <p className="mt-1">{link.customerName}</p>
          <p className="break-all text-xs text-muted">{link.customerEmail}</p>
        </div>
      </div>
      <p className="mt-6 text-sm">
        <span className="font-medium tabular-nums">{usd(paid && link.amountReceivedUsd != null ? link.amountReceivedUsd : link.amountUsd)} USD</span>
        <span className="text-muted"> {paid ? "paid" : "due"} </span>
        {link.paidAt ? formatDate(link.paidAt) : link.sentAt ? `sent ${formatDate(link.sentAt)}` : `created ${formatDate(link.createdAt)}`}
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr className="border-b border-[var(--admin-border)]">
              <th className="py-2 font-medium">Description</th>
              <th className="py-2 pl-3 text-right font-medium">Qty</th>
              <th className="py-2 pl-3 text-right font-medium">Rate</th>
              <th className="py-2 pl-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {link.lineItems.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-3 text-muted">
                  No line items.
                </td>
              </tr>
            ) : (
              link.lineItems.map((item, index) => (
                <tr key={`${item.name}-${index}`} className="border-b border-[var(--admin-border)]">
                  <td className="py-2">
                    <p>{item.name}</p>
                    {item.description ? <p className="text-xs text-muted">{item.description}</p> : null}
                  </td>
                  <td className="py-2 pl-3 text-right tabular-nums whitespace-nowrap">{item.quantity}</td>
                  <td className="py-2 pl-3 text-right tabular-nums whitespace-nowrap">{usd(item.unitPriceUsd)}</td>
                  <td className="py-2 pl-3 text-right tabular-nums whitespace-nowrap">{usd(item.quantity * item.unitPriceUsd)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-muted">Subtotal</span>
          <span className="tabular-nums">{usd(link.amountUsd)}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted">{link.currency}</span>
          <span className="tabular-nums">{formatMoney(link.amountLocal, link.currency)}</span>
        </div>
        <div className="flex justify-between gap-3 border-t border-[var(--admin-border)] pt-2 font-medium">
          <span>Total</span>
          <span className="tabular-nums">{usd(link.amountUsd)}</span>
        </div>
      </div>
      {link.notes ? <p className="mt-4 whitespace-pre-wrap text-xs leading-relaxed text-muted">{link.notes}</p> : null}
      {agreement ? (
        <p className="mt-4 text-xs text-muted">
          Agreement{" "}
          <Link href={`/admin/contracts/${link.contractEngagementId}`} className="text-foreground hover:underline">
            {agreement.reference}
          </Link>
        </p>
      ) : null}
    </article>
  );
}

function InvoiceRail({
  link,
  agreement,
  cardProcessor,
  onCopy,
}: {
  link: PaymentLink;
  agreement: InvoiceAgreementRef | null;
  cardProcessor: CardProcessor;
  onCopy: () => void;
}) {
  const events = [
    { at: link.createdAt, text: "Invoice created" },
    link.sentAt ? { at: link.sentAt, text: "Sent to customer" } : null,
    link.paidAt ? { at: link.paidAt, text: "Payment received" } : null,
    link.receiptSentAt ? { at: link.receiptSentAt, text: "Receipt emailed" } : null,
  ].flatMap((event) => (event ? [event] : []));

  return (
    <aside className="space-y-5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">Amount</p>
          <p className="mt-1 text-2xl font-medium tabular-nums">{usd(link.amountUsd)}</p>
        </div>
        <Link href="/admin/payment-links" aria-label="Close invoice" className="text-muted hover:text-foreground">
          ×
        </Link>
      </div>
      <StatusBadge status={link.status} />
      <dl className="space-y-2 text-sm">
        <RailRow label="Invoice no.">{link.invoiceNumber}</RailRow>
        <RailRow label="Issued">{formatDate(link.sentAt ?? link.createdAt)}</RailRow>
        <RailRow label="Paid">{link.paidAt ? formatDate(link.paidAt) : "Not paid"}</RailRow>
        <RailRow label="Billed to">{link.customerName}</RailRow>
        <RailRow label="Email">{link.customerEmail}</RailRow>
        <RailRow label="Currency">{link.currency}</RailRow>
        <RailRow label="Method">{formatLinkProcessorLine(link, cardProcessor)}</RailRow>
        {agreement ? (
          <RailRow label="Agreement">
            <Link href={`/admin/contracts/${link.contractEngagementId}`} className="hover:underline">
              {agreement.reference}
            </Link>
          </RailRow>
        ) : null}
      </dl>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onCopy}
          className="h-8 rounded-lg border border-[var(--admin-border)] px-3 text-xs hover:bg-[var(--admin-surface-hover)]"
        >
          Copy link
        </button>
        <a
          href={`/pay/${link.slug}`}
          className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--admin-border)] px-3 text-xs hover:bg-[var(--admin-surface-hover)]"
        >
          Open payment page
        </a>
        {link.status !== "PAID" && link.status !== "CANCELLED" ? <SendLinkButton id={link.id} /> : null}
      </div>
      <div>
        <p className="text-xs text-muted">Activity</p>
        <ul className="mt-2 space-y-2">
          {events
            .sort((a, b) => b.at - a.at)
            .map((event) => (
              <li key={`${event.at}-${event.text}`} className="text-sm">
                <p>{event.text}</p>
                <p className="text-xs text-muted">{formatDate(event.at)}</p>
              </li>
            ))}
        </ul>
      </div>
    </aside>
  );
}

function RailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-all text-right">{children}</dd>
    </div>
  );
}
