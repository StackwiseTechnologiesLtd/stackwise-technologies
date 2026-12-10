"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { EnvironmentBadge } from "@/components/admin/EnvironmentBadge";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { formatMoney } from "@/lib/currency";
import { formatDateTime } from "@/lib/format-datetime";
import { resolvePaymentEnvironment } from "@/lib/kpay/environment";
import type { CardProcessor } from "@/lib/payments/processor";
import { formatLinkProcessorLine } from "@/lib/payments/payment-source";
import type { PaymentLink, PaymentLinkStatus } from "@/lib/payments/types";
import { StackwiseSelect } from "@/components/stackwise";

const STATUS_OPTIONS: Array<PaymentLinkStatus | "ALL"> = [
  "ALL",
  "DRAFT",
  "SENT",
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELLED",
  "EXPIRED",
];

function AmountCell({ link }: { link: PaymentLink }) {
  return (
    <div>
      <p className="font-medium tabular-nums">${link.amountUsd.toFixed(2)}</p>
      <p className="text-xs text-muted tabular-nums">
        {formatMoney(link.amountLocal, link.currency)}
      </p>
    </div>
  );
}

export function PaymentLinksTable({
  links,
  cardProcessor,
  emptyMessage = "No payment links match your filters.",
}: {
  links: PaymentLink[];
  cardProcessor: CardProcessor;
  emptyMessage?: string;
}) {
  const [status, setStatus] = useState<PaymentLinkStatus | "ALL">("ALL");

  const filtered = useMemo(
    () => links.filter((link) => status === "ALL" || link.status === status),
    [links, status],
  );

  return (
    <AdminDataTable
      rows={filtered}
      rowKey={(link) => link.id}
      searchPlaceholder="Search invoice, customer, or email"
      defaultOrderBy="created"
      defaultOrder="desc"
      minWidth="720px"
      empty={links.length === 0 ? emptyMessage : "No payment links match your filters."}
      searchText={(link) => `${link.invoiceNumber} ${link.customerName} ${link.customerEmail}`}
      toolbar={
        <div className="w-full sm:w-44">
          <StackwiseSelect<PaymentLinkStatus | "ALL">
            aria-label="Filter by status"
            value={status}
            onChange={setStatus}
            options={STATUS_OPTIONS.map((option) => ({
              value: option,
              label: option === "ALL" ? "All statuses" : option,
            }))}
          />
        </div>
      }
      columns={[
        {
          id: "invoice",
          label: "Invoice",
          sortValue: (link) => link.invoiceNumber,
          render: (link) => (
            <div className="flex flex-col gap-1">
              <Link href={`/admin/payment-links/${link.id}`} className="font-mono text-accent hover:underline">
                {link.invoiceNumber}
              </Link>
              <EnvironmentBadge environment={resolvePaymentEnvironment(link)} compact />
            </div>
          ),
        },
        {
          id: "customer",
          label: "Customer",
          sortValue: (link) => link.customerName,
          render: (link) => (
            <>
              <p>{link.customerName}</p>
              <p className="text-xs text-muted">{link.customerEmail}</p>
            </>
          ),
        },
        {
          id: "amount",
          label: "Amount",
          sortValue: (link) => link.amountUsd,
          render: (link) => <AmountCell link={link} />,
        },
        {
          id: "status",
          label: "Status",
          sortValue: (link) => link.status,
          render: (link) => (
            <div className="flex flex-col gap-1">
              <StatusBadge status={link.status} />
              <p className="text-[11px] text-muted tabular-nums">
                1 USD = {link.exchangeRate.toFixed(4)} {link.currency}
              </p>
            </div>
          ),
        },
        {
          id: "created",
          label: "Created",
          sortValue: (link) => link.createdAt,
          className: "text-muted",
          render: (link) => (
            <>
              <p className="tabular-nums">{formatDateTime(link.createdAt)}</p>
              <p className="mt-0.5 text-[11px]">{formatLinkProcessorLine(link, cardProcessor)}</p>
            </>
          ),
        },
      ]}
    />
  );
}
