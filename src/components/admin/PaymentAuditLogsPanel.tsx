"use client";

import { useMemo, useState } from "react";
import { PaymentAuditLogTable } from "@/components/admin/PaymentAuditLogTable";
import type {
  PaymentAuditEvent,
  PaymentAuditLog,
  PaymentAuditLogWithLink,
} from "@/lib/db/payment-audit";
import { StackwiseSelect } from "@/components/stackwise";
import { PAYMENT_AUDIT_EVENT_LABELS } from "@/lib/payments/audit-labels";

const EVENT_OPTIONS: Array<PaymentAuditEvent | "ALL"> = [
  "ALL",
  "PAY_PAGE_VIEW",
  "PAYMENT_INIT",
  "RECEIPT_VIEW",
  "RETURN_CALLBACK",
  "MANUAL_PAYMENT_RECORDED",
  "INVOICE_EMAIL_SENT",
  "RECEIPT_EMAIL_SENT",
];

type AuditRow = PaymentAuditLog | PaymentAuditLogWithLink;

export function PaymentAuditLogsPanel({
  logs,
  showInvoice = false,
  totalCount,
}: {
  logs: AuditRow[];
  showInvoice?: boolean;
  totalCount?: number;
}) {
  const [event, setEvent] = useState<PaymentAuditEvent | "ALL">("ALL");

  const filtered = useMemo(() => {
    if (event === "ALL") return logs;
    return logs.filter((log) => log.event === event);
  }, [event, logs]);

  const loadedCount = totalCount ?? logs.length;

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">
        {filtered.length} log{filtered.length === 1 ? "" : "s"}
        {filtered.length !== loadedCount ? ` (filtered from ${loadedCount})` : ""}
      </p>
      <PaymentAuditLogTable
        logs={filtered}
        showInvoice={showInvoice}
        toolbar={
          <div className="w-52">
            <StackwiseSelect<PaymentAuditEvent | "ALL">
              aria-label="Filter by event"
              value={event}
              onChange={setEvent}
              options={EVENT_OPTIONS.map((option) => ({
                value: option,
                label: option === "ALL" ? "All events" : PAYMENT_AUDIT_EVENT_LABELS[option],
              }))}
            />
          </div>
        }
      />
    </div>
  );
}
