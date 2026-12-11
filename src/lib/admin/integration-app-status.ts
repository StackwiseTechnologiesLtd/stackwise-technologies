import type { IntegrationServiceStatus } from "@/lib/integrations/repository";

/** Maps Admin Home app marks to rows from `getIntegrationsStatus().services`. */
export const APP_INTEGRATION_SERVICE_ID: Partial<
  Record<
    | "slack"
    | "paystack"
    | "instagram"
    | "linkedin"
    | "x"
    | "firecrawl"
    | "huginn"
    | "freehire"
    | "crm",
    IntegrationServiceStatus["id"]
  >
> = {
  instagram: "instagram",
  linkedin: "harvest",
  x: "harvest",
  huginn: "huginn",
  freehire: "freehire",
  crm: "crm",
};

export function findIntegrationService(
  services: IntegrationServiceStatus[],
  id: IntegrationServiceStatus["id"] | undefined,
): IntegrationServiceStatus | null {
  if (!id) return null;
  return services.find((service) => service.id === id) ?? null;
}

function formatHeard(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** One-line connection chip for an app card; null when there is no integration row. */
export function appIntegrationChip(
  service: IntegrationServiceStatus | null,
): { tone: "ok" | "warn" | "muted"; text: string } | null {
  if (!service) return null;
  if (!service.configured) {
    return { tone: "warn", text: "Not connected" };
  }
  const heard = formatHeard(service.lastSuccessAt);
  if (heard) return { tone: "ok", text: `Last success ${heard}` };
  return { tone: "muted", text: "Ready · no events yet" };
}