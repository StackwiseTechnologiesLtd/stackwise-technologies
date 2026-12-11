import { firecrawlHealth } from "@/lib/integrations/firecrawl-client";

export type IntegrationAppFlags = {
  slack: boolean;
  paystack: boolean;
  firecrawl: boolean;
};

export function integrationAppFlagsFromEnv(): IntegrationAppFlags {
  return {
    slack: Boolean(
      process.env.MARC_SLACK_USER_TOKEN?.trim() ||
        process.env.SLACK_BOT_TOKEN?.trim() ||
        process.env.SLACK_APPROVAL_WEBHOOK_URL?.trim(),
    ),
    paystack: Boolean(process.env.PAYSTACK_SECRET_KEY?.trim()),
    firecrawl: Boolean(
      process.env.FIRECRAWL_API_BASE?.trim() ||
        process.env.FIRECRAWL_API_KEY?.trim() ||
        process.env.NODE_ENV !== "production",
    ),
  };
}

export async function resolveIntegrationAppFlags(options?: {
  probeFirecrawl?: boolean;
}): Promise<IntegrationAppFlags> {
  const base = integrationAppFlagsFromEnv();
  if (!options?.probeFirecrawl) return base;
  const ok = await firecrawlHealth();
  return { ...base, firecrawl: ok };
}