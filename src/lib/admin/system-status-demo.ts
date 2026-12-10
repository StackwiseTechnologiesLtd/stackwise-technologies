import type { StatusDayState, SystemStatusSeries } from "@/components/stackwise/SystemStatusCard";

const DAYS = 60;

function fillOperational(): StatusDayState[] {
  return Array.from({ length: DAYS }, () => "operational");
}

/** Gallery / docs default — matches the reference layout. */
export function systemStatusDemoServices(): SystemStatusSeries[] {
  const bank = fillOperational();
  bank[DAYS - 8] = "degraded";

  const payments = fillOperational();

  const reports = fillOperational();
  reports[DAYS - 28] = "maintenance";

  return [
    {
      id: "bank-sync",
      name: "Bank sync",
      uptimePercent: 99.94,
      history: bank,
      indicatorStatus: "degraded",
    },
    {
      id: "payments",
      name: "Payments",
      uptimePercent: 100,
      history: payments,
      indicatorStatus: "operational",
    },
    {
      id: "reports",
      name: "Reports & exports",
      uptimePercent: 99.99,
      history: reports,
      indicatorStatus: "degraded",
    },
  ];
}