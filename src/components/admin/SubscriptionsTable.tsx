import Link from "next/link";
import { AdminDataTable } from "@/components/admin/AdminDataTable";
import { formatMoney } from "@/lib/currency";
import { formatDateTime } from "@/lib/format-datetime";
import {
  formatSubscriptionInterval,
  subscriptionAmountMajor,
  type MaintenanceSubscription,
} from "@/lib/subscriptions/types";
export function SubscriptionsTable({
  subscriptions,
}: {
  subscriptions: MaintenanceSubscription[];
}) {
  return (
    <AdminDataTable
      rows={subscriptions}
      rowKey={(sub) => sub.id}
      searchPlaceholder="Search subscriptions"
      defaultOrderBy="created"
      defaultOrder="desc"
      minWidth="640px"
      searchText={(sub) => `${sub.customerName} ${sub.customerEmail} ${sub.description} ${sub.status}`}
      columns={[
        {
          id: "customer",
          label: "Customer",
          sortValue: (sub) => sub.customerName,
          render: (sub) => (
            <>
              <Link href={`/admin/subscriptions/${sub.id}`} className="font-medium text-accent hover:underline">
                {sub.customerName}
              </Link>
              <p className="text-xs text-muted">{sub.customerEmail}</p>
            </>
          ),
        },
        {
          id: "plan",
          label: "Plan",
          sortValue: (sub) => sub.description,
          render: (sub) => (
            <>
              <p>{sub.description}</p>
              <p className="text-xs text-muted">
                {formatMoney(subscriptionAmountMajor(sub), sub.currency)} · {formatSubscriptionInterval(sub.interval)}
              </p>
            </>
          ),
        },
        {
          id: "status",
          label: "Status",
          sortValue: (sub) => sub.status,
          render: (sub) => sub.status,
        },
        {
          id: "created",
          label: "Created",
          sortValue: (sub) => sub.createdAt,
          render: (sub) => <span className="text-muted">{formatDateTime(sub.createdAt)}</span>,
        },
      ]}
    />
  );
}
