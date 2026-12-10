"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { AuditLogDetailDialog } from "@/components/admin/AuditLogDetailDialog";
import type { PaymentAuditLog, PaymentAuditLogWithLink } from "@/lib/db/payment-audit";
import { formatIpGeoSummary, ipGeoSearchText } from "@/lib/ip-geo";
import {
  formatAuditTimestamp,
  formatPaymentInitAuditDetail,
  PAYMENT_AUDIT_EVENT_LABELS,
} from "@/lib/payments/audit-labels";

type AuditRow = PaymentAuditLog | PaymentAuditLogWithLink;

function hasLinkContext(log: AuditRow): log is PaymentAuditLogWithLink {
  return "invoiceNumber" in log && "customerName" in log;
}

function UserAgentPreview({
  userAgent,
  onOpen,
}: {
  userAgent: string | null;
  onOpen: () => void;
}) {
  if (!userAgent) {
    return <span className="text-muted">—</span>;
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="max-w-[11rem] text-left text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent sm:max-w-[14rem]"
      aria-label="View full access log details"
    >
      <span className="line-clamp-2 text-xs leading-snug break-all">{userAgent}</span>
    </button>
  );
}

export function PaymentAuditLogTable({
  logs,
  showInvoice = false,
  emptyMessage = "No access logs match your filters.",
  toolbar,
}: {
  logs: AuditRow[];
  showInvoice?: boolean;
  emptyMessage?: string;
  toolbar?: ReactNode;
}) {
  const [selectedLog, setSelectedLog] = useState<AuditRow | null>(null);
  const columns = [
    {
      id: "when",
      label: "When",
      sortValue: (log: AuditRow) => log.createdAt,
      className: "whitespace-nowrap text-muted",
      render: (log: AuditRow) => formatAuditTimestamp(log.createdAt),
    },
    ...(showInvoice
      ? [
          {
            id: "invoice",
            label: "Invoice",
            sortValue: (log: AuditRow) => (hasLinkContext(log) ? log.invoiceNumber : ""),
            className: "whitespace-nowrap",
            render: (log: AuditRow) =>
              hasLinkContext(log) ? (
                <>
                  <Link href={`/admin/payment-links/${log.paymentLinkId}`} className="font-mono text-accent hover:underline">
                    {log.invoiceNumber}
                  </Link>
                  <p className="text-muted">{log.customerName}</p>
                </>
              ) : (
                "—"
              ),
          },
        ]
      : []),
    {
      id: "event",
      label: "Event",
      sortValue: (log: AuditRow) => PAYMENT_AUDIT_EVENT_LABELS[log.event] ?? log.event,
      className: "whitespace-nowrap",
      render: (log: AuditRow) => (
        <>
          <p>{PAYMENT_AUDIT_EVENT_LABELS[log.event] ?? log.event}</p>
          {log.event === "PAYMENT_INIT" && formatPaymentInitAuditDetail(log.metadata) ? (
            <p className="mt-0.5 text-[11px] text-muted">{formatPaymentInitAuditDetail(log.metadata)}</p>
          ) : null}
        </>
      ),
    },
    {
      id: "ip",
      label: "IP",
      sortValue: (log: AuditRow) => log.ipAddress ?? "",
      className: "font-mono text-xs sm:text-sm",
      render: (log: AuditRow) => {
        const geoSummary = formatIpGeoSummary(log.ipGeo);
        return (
          <>
            <span>{log.ipAddress ?? "—"}</span>
            {geoSummary ? <p className="mt-0.5 font-sans text-[11px] font-normal text-muted">{geoSummary}</p> : null}
          </>
        );
      },
    },
    {
      id: "agent",
      label: "User agent",
      sortValue: (log: AuditRow) => log.userAgent ?? "",
      render: (log: AuditRow) => (
        <UserAgentPreview userAgent={log.userAgent} onOpen={() => setSelectedLog(log)} />
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        rows={logs}
        columns={columns}
        rowKey={(log) => log.id}
        searchPlaceholder="Search access logs"
        defaultOrderBy="when"
        defaultOrder="desc"
        minWidth="720px"
        empty={emptyMessage}
        toolbar={toolbar}
        searchText={(log) =>
          [
            formatAuditTimestamp(log.createdAt),
            hasLinkContext(log) ? `${log.invoiceNumber} ${log.customerName}` : "",
            PAYMENT_AUDIT_EVENT_LABELS[log.event] ?? log.event,
            log.ipAddress ?? "",
            ipGeoSearchText(log.ipGeo),
            log.userAgent ?? "",
          ].join(" ")
        }
      />
      <AuditLogDetailDialog log={selectedLog} onClose={() => setSelectedLog(null)} />
    </>
  );
}
