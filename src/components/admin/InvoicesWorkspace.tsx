"use client";

import { AdminAreaSparkline } from "@/components/admin/AdminAreaSparkline";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { InvoiceCreateDialog } from "@/components/admin/InvoiceCreateDialog";
import { SendLinkButton } from "@/components/admin/SendLinkButton";
import { StatusBadge } from "@/components/admin/StatusBadge";
import Mark from "@/components/Mark";
import { useToast } from "@/components/ToastProvider";
import type { InvoiceAgreementRef } from "@/lib/admin/invoice-board";
import { COMPANY_RC, COMPANY_WEBSITE } from "@/lib/company";
import { EMAIL, SITE_NAME } from "@/lib/content";
import { formatMoney } from "@/lib/currency";
import { formatDate } from "@/lib/format-datetime";
import { displayPaymentReference } from "@/lib/payments/payment-display";
import { formatLinkProcessorLine } from "@/lib/payments/payment-source";
import type { CardProcessor } from "@/lib/payments/processor";
import {
  matchesOpenInvoiceAgeBucket,
  openInvoiceAgeDays,
  tallyOpenInvoiceAgeBuckets,
  type OpenInvoiceAgeBucket,
} from "@/lib/admin/invoice-open-aging";
import type { PaymentLink, PaymentLinkStatus } from "@/lib/payments/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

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

function matchesStaleFilter(link: PaymentLink, staleMinDays: number | undefined): boolean {
  if (!staleMinDays) return true;
  if (link.status !== "SENT" && link.status !== "PENDING") return false;
  return openInvoiceAgeDays(link) >= staleMinDays;
}

function usd(amount: number): string {
  return formatMoney(amount, "USD");
}

function monthKey(ms: number): string {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}`;
}

function recentMonths(count: number): { key: string; label: string }[] {
  const now = new Date();
  const months: { key: string; label: string }[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({
      key: `${date.getUTCFullYear()}-${date.getUTCMonth()}`,
      label: date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
    });
  }
  return months;
}

const INVOICE_MONTHS = recentMonths(6);

function sumInMonths(links: PaymentLink[], at: (link: PaymentLink) => number | null): number[] {
  const totals = new Map(INVOICE_MONTHS.map((month) => [month.key, 0]));
  for (const link of links) {
    const stamp = at(link);
    if (stamp == null) continue;
    const key = monthKey(stamp);
    if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + link.amountUsd);
  }
  return INVOICE_MONTHS.map((month) => totals.get(month.key) ?? 0);
}

function Metric({
  label,
  value,
  caption,
  series,
  color,
}: {
  label: string;
  value: string;
  caption: string;
  series: number[];
  color: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="mt-2 text-2xl font-medium tracking-tight tabular-nums">{value}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">{caption}</p>
      </div>
      <AdminAreaSparkline
        values={series}
        labels={INVOICE_MONTHS.map((month) => month.label)}
        color={color}
      />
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
  initialBucket = "all",
  staleMinDays,
  ageBucket,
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
  initialBucket?: Bucket;
  staleMinDays?: number;
  ageBucket?: OpenInvoiceAgeBucket;
  children?: ReactNode;
}) {
  const router = useRouter();
  const toast = useToast();
  const selectedLive = liveLinks.some((link) => link.id === selectedId);
  const [scope, setScope] = useState<Scope>(selectedId && !selectedLive ? "test" : "live");
  const [bucket, setBucket] = useState<Bucket>(initialBucket);
  const [creating, setCreating] = useState(false);

  const links = scope === "test" ? testLinks : liveLinks;
  const selected = [...liveLinks, ...testLinks].find((link) => link.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const tally = { all: links.length, draft: 0, sent: 0, paid: 0, closed: 0 };
    for (const link of links) tally[invoiceBucket(link.status)] += 1;
    return tally;
  }, [links]);

  const filtered = useMemo(() => {
    let rows = bucket === "all" ? links : links.filter((link) => invoiceBucket(link.status) === bucket);
    if (staleMinDays) {
      rows = rows.filter((link) => matchesStaleFilter(link, staleMinDays));
    }
    if (ageBucket) {
      rows = rows.filter((link) => matchesOpenInvoiceAgeBucket(link, ageBucket));
    }
    return rows;
  }, [bucket, links, staleMinDays, ageBucket]);

  const open = links.filter((link) => link.status === "SENT" || link.status === "PENDING");
  const openAging = useMemo(() => tallyOpenInvoiceAgeBuckets(links), [links]);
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
      pageSize={25}
      minWidth="64rem"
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
        {
          id: "status",
          label: "Status",
          sortValue: (link) => link.status,
          render: (link) => <StatusBadge status={link.status} />,
        },
        {
          id: "issued",
          label: "Issued",
          sortValue: (link) => link.sentAt ?? link.createdAt,
          className: "text-muted",
          render: (link) => formatDate(link.sentAt ?? link.createdAt),
        },
        {
          id: "paid",
          label: "Paid",
          sortValue: (link) => link.paidAt ?? 0,
          className: "text-muted",
          render: (link) => (link.paidAt ? formatDate(link.paidAt) : "—"),
        },
        {
          id: "agreement",
          label: "Agreement",
          sortValue: (link) =>
            (link.contractEngagementId && agreements[link.contractEngagementId]?.reference) || "",
          render: (link) => {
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
          sortValue: (link) => formatLinkProcessorLine(link, cardProcessor),
          className: "text-muted",
          render: (link) => formatLinkProcessorLine(link, cardProcessor),
        },
      ]}
    />
  );

  if (selected) {
    return (
      <InvoiceSheet
        link={selected}
        agreement={selected.contractEngagementId ? agreements[selected.contractEngagementId] : null}
        cardProcessor={cardProcessor}
        onCopy={() => void copyLink(selected)}
      >
        {children}
      </InvoiceSheet>
    );
  }

  return (
    <div>
      {staleMinDays ? (
        <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100/90">
          Showing sent invoices open at least {staleMinDays} days.{" "}
          <Link href="/admin/payment-links" className="underline underline-offset-2">
            Clear filter
          </Link>
        </p>
      ) : null}
      {ageBucket ? (
        <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-100/90">
          Open invoice aging: {ageBucket === "0-7" ? "0–7 days" : ageBucket === "8-30" ? "8–30 days" : "30+ days"}.{" "}
          <Link href="/admin/payment-links?bucket=sent" className="underline underline-offset-2">
            Clear aging filter
          </Link>
        </p>
      ) : null}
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm ${bucket === item.id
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

      <div className="mt-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-panel)] p-3">
        <p className="text-xs font-medium text-muted">Open invoice aging</p>
        <p className="mt-0.5 text-[11px] text-muted">
          Sent or pending links by days since sent (or created).
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {(
            [
              { id: "0-7" as const, label: "0–7 days", hint: "Fresh outstanding" },
              { id: "8-30" as const, label: "8–30 days", hint: "Follow up" },
              { id: "30+" as const, label: "30+ days", hint: "At risk" },
            ] as const
          ).map((item) => {
            const active = ageBucket === item.id;
            return (
              <Link
                key={item.id}
                href={`/admin/payment-links?bucket=sent&age=${encodeURIComponent(item.id)}`}
                className={`rounded-lg border px-3 py-2 transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--admin-nav-active)]"
                    : "border-[var(--admin-border)] hover:border-white/20"
                }`}
              >
                <span className="block text-lg font-medium tabular-nums">{openAging[item.id]}</span>
                <span className="block text-xs font-medium">{item.label}</span>
                <span className="block text-[11px] text-muted">{item.hint}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Outstanding"
            value={usd(openTotal)}
            caption={`${open.length} waiting for payment`}
            series={sumInMonths(open, (link) => link.sentAt ?? link.createdAt)}
            color="#fb7185"
          />
          <Metric
            label="Collected this month"
            value={usd(monthTotal)}
            caption={`${paidThisMonth.length} paid this month`}
            series={sumInMonths(paid, (link) => link.paidAt)}
            color="#34d399"
          />
          <Metric
            label="Collected"
            value={usd(paidTotal)}
            caption={`${paid.length} paid in total`}
            series={sumInMonths(paid, (link) => link.paidAt)}
            color="#e7e5e4"
          />
          <Metric
            label="Drafts"
            value={usd(draftTotal)}
            caption={`${drafts.length} not sent yet`}
            series={sumInMonths(drafts, (link) => link.createdAt)}
            color="#a8a29e"
          />
      </div>

      <div className="mt-4">
        <div className="min-w-0">{table}</div>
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

function InvoiceSheet({
  link,
  agreement,
  cardProcessor,
  onCopy,
  children,
}: {
  link: PaymentLink;
  agreement: InvoiceAgreementRef | null;
  cardProcessor: CardProcessor;
  onCopy: () => void;
  children?: ReactNode;
}) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [zoom, setZoom] = useState(1);
  const paid = link.status === "PAID";
  const amount = paid && link.amountReceivedUsd != null ? link.amountReceivedUsd : link.amountUsd;
  const reference = displayPaymentReference(link);
  const method = formatLinkProcessorLine(link, cardProcessor);
  const subtitle = link.lineItems.map((item) => item.name).filter(Boolean).join(" · ") || "Payment";
  const when = paid && link.paidAt
    ? `paid ${formatDate(link.paidAt)}`
    : link.sentAt
      ? `sent ${formatDate(link.sentAt)}`
      : `created ${formatDate(link.createdAt)}`;
  const events = [
    { at: link.createdAt, text: "Invoice created" },
    link.sentAt ? { at: link.sentAt, text: "Sent to customer" } : null,
    link.paidAt ? { at: link.paidAt, text: "Paid in full" } : null,
    link.receiptSentAt ? { at: link.receiptSentAt, text: "Receipt emailed" } : null,
  ].flatMap((event) => (event ? [event] : []));

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (menuOpen) setMenuOpen(false);
      else router.push("/admin/payment-links");
    }
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [menuOpen, router]);

  return (
    <aside
      className="fixed top-12 right-0 bottom-0 left-0 z-30 flex flex-col border-l border-[var(--admin-border)] bg-[var(--admin-canvas)] lg:left-[var(--admin-sidebar-width)]"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${link.invoiceNumber}`}
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--admin-border)] px-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-sm">{link.invoiceNumber}</span>
          <StatusBadge status={link.status} />
          <span className="hidden text-sm tabular-nums text-muted sm:inline">{usd(amount)}</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="relative" ref={menuRef}>
            <IconButton label="More invoice actions" pressed={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              <EllipsisIcon />
            </IconButton>
            {menuOpen ? (
              <div className="absolute right-0 z-10 mt-1 w-52 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-1 shadow-xl">
                <MenuButton onClick={() => { onCopy(); setMenuOpen(false); }}>Copy link</MenuButton>
                <a
                  href={`/pay/${link.slug}`}
                  className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--admin-surface-hover)]"
                >
                  Open payment page
                </a>
                {link.status === "PAID" ? (
                  <a
                    href={`/pay/${link.slug}/receipt`}
                    className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--admin-surface-hover)]"
                  >
                    View receipt
                  </a>
                ) : null}
                {link.status !== "PAID" && link.status !== "CANCELLED" ? (
                  <SendLinkButton
                    id={link.id}
                    status={link.status}
                    className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-[var(--admin-surface-hover)]"
                  />
                ) : null}
              </div>
            ) : null}
          </div>
          <IconButton
            label={detailsOpen ? "Hide details" : "Show details"}
            pressed={detailsOpen}
            onClick={() => setDetailsOpen((open) => !open)}
          >
            <PanelIcon />
          </IconButton>
          <Link
            href="/admin/payment-links"
            aria-label="Close"
            className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
          >
            <CloseIcon />
          </Link>
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div
          className="relative min-w-0 flex-1 overflow-auto pl-11"
          style={{
            backgroundImage: "radial-gradient(circle, var(--admin-border) 1px, transparent 1.2px)",
            backgroundSize: "18px 18px",
          }}
        >
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1">
            <IconButton label="Zoom in" onClick={() => setZoom((value) => Math.min(1.25, Number((value + 0.1).toFixed(2))))}>
              <span className="text-sm leading-none">+</span>
            </IconButton>
            <IconButton label="Zoom out" onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.1).toFixed(2))))}>
              <span className="text-sm leading-none">−</span>
            </IconButton>
            <IconButton label="Fit to width" onClick={() => setZoom(1)}>
              <span className="text-[10px] leading-none">Fit</span>
            </IconButton>
          </div>
          <div className="mx-auto w-full max-w-[760px] px-4 py-8" style={{ zoom }}>
            <article className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-medium">Invoice</h2>
                  <p className="mt-1 text-sm text-muted">{subtitle}</p>
                </div>
                <Mark className="size-9 shrink-0" gradientId={`sw-invoice-${link.id}`} />
              </div>
              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted">Invoice no.</dt>
                  <dd className="mt-1 font-mono">{link.invoiceNumber}</dd>
                </div>
                <div className="sm:text-right">
                  <dt className="text-xs text-muted">Issued</dt>
                  <dd className="mt-1">{formatDate(link.sentAt ?? link.createdAt)}</dd>
                </div>
              </dl>
              <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted">From</p>
                  <p className="mt-1">{SITE_NAME}</p>
                  <p className="text-xs text-muted">{EMAIL}</p>
                  <p className="text-xs text-muted">{COMPANY_WEBSITE}</p>
                  <p className="text-xs text-muted">RC {COMPANY_RC}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-muted">Bill to</p>
                  <p className="mt-1">{link.customerName}</p>
                  <p className="break-all text-xs text-muted">{link.customerEmail}</p>
                </div>
              </div>
              <p className="mt-6 text-sm font-medium tabular-nums">
                {usd(amount)} USD {when}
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
                        <td colSpan={4} className="py-3 text-muted">No line items.</td>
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
              <div className="mt-4 ml-auto w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-muted">Subtotal</span>
                  <span className="tabular-nums">{usd(link.amountUsd)}</span>
                </div>
                {link.currency !== "USD" ? (
                  <div className="flex justify-between gap-3">
                    <span className="text-muted">{link.currency}</span>
                    <span className="tabular-nums">{formatMoney(link.amountLocal, link.currency)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between gap-3 border-t border-[var(--admin-border)] pt-2 font-medium">
                  <span>Total</span>
                  <span className="tabular-nums">{usd(amount)}</span>
                </div>
              </div>
              {reference || method || link.paymentNotes || link.notes ? (
                <div className="mt-6 text-xs leading-relaxed text-muted">
                  <p className="text-foreground">Payment details</p>
                  <p className="mt-1">{method}</p>
                  {reference ? <p>Reference: {reference}</p> : null}
                  {link.paymentNotes ? <p className="mt-1 whitespace-pre-wrap">{link.paymentNotes}</p> : null}
                  {link.notes ? <p className="mt-1 whitespace-pre-wrap">{link.notes}</p> : null}
                </div>
              ) : null}
            </article>
          </div>
          {children ? (
            <details className="mx-auto w-full max-w-[760px] px-4 pb-8">
              <summary className="cursor-pointer text-sm text-muted">Payment record</summary>
              <div className="mt-3 space-y-4">{children}</div>
            </details>
          ) : null}
        </div>
        {detailsOpen ? (
          <div className="hidden w-[280px] shrink-0 overflow-auto border-l border-[var(--admin-border)] p-4 lg:block">
            <p className="text-xs text-muted">Amount</p>
            <p className="mt-1 text-2xl font-medium tabular-nums">{usd(amount)}</p>
            <div className="mt-3">
              <StatusBadge status={link.status} />
            </div>
            <h3 className="mt-5 text-sm font-medium">Details</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <RailRow label="Status">{link.status === "PAID" ? "Paid" : link.status === "DRAFT" ? "Draft" : link.status === "SENT" || link.status === "PENDING" ? "Sent" : "Closed"}</RailRow>
              <RailRow label="Invoice no.">{link.invoiceNumber}</RailRow>
              <RailRow label="Issued">{formatDate(link.sentAt ?? link.createdAt)}</RailRow>
              <RailRow label="Paid">{link.paidAt ? formatDate(link.paidAt) : "Not paid"}</RailRow>
              <RailRow label="Billed to">{link.customerName}</RailRow>
              <RailRow label="Email">{link.customerEmail}</RailRow>
              <RailRow label="Currency">{link.currency}</RailRow>
              <RailRow label="Method">{method}</RailRow>
              {agreement ? (
                <RailRow label="Agreement">
                  <Link href={`/admin/contracts/${link.contractEngagementId}`} className="hover:underline">
                    {agreement.reference}
                  </Link>
                </RailRow>
              ) : null}
            </dl>
            <h3 className="mt-5 text-sm font-medium">Activity</h3>
            <ul className="mt-3 space-y-3">
              {events
                .sort((a, b) => b.at - a.at)
                .map((event) => (
                  <li key={`${event.at}-${event.text}`} className="flex gap-2 text-sm">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>
                      <span className="block">{event.text}</span>
                      <span className="text-xs text-muted">{formatDate(event.at)}</span>
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function IconButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex size-7 items-center justify-center rounded-md hover:bg-[var(--admin-surface-hover)] ${pressed ? "bg-[var(--admin-surface-hover)] text-foreground" : "text-muted"}`}
    >
      {children}
    </button>
  );
}

function MenuButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-[var(--admin-surface-hover)]"
    >
      {children}
    </button>
  );
}

function EllipsisIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <circle cx="3" cy="8" r="1.2" />
      <circle cx="8" cy="8" r="1.2" />
      <circle cx="13" cy="8" r="1.2" />
    </svg>
  );
}

function PanelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <path d="M10 2.5v11" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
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
