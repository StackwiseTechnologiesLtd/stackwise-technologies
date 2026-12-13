import type { AgencyDueMilestone } from "@/lib/agency/types";
import type { ContractStatus } from "@/lib/contracts/types";
import type { CrmOpportunity } from "@/lib/crm/types";
import type { PlatformCredentialStatus } from "@/lib/growth/types";
import type { IntegrationServiceStatus } from "@/lib/integrations/repository";
import type {
  InstagramDeliveryMetrics,
  InstagramOpsStatus,
} from "@/lib/instagram/types";
import type { JobApplication, JobApplicationStats } from "@/lib/jobs/applications";
import type { PaymentLink } from "@/lib/payments/types";
import type { PipelineStatus } from "@/lib/growth/types";

export type AgencyCrmStageCount = {
  stage: PipelineStatus;
  label: string;
  count: number;
};

export type AgencyRecentPaymentLink = {
  id: string;
  slug: string;
  customerName: string;
  status: PaymentLink["status"];
  amountUsd: number;
  updatedAt: string;
};

export type AgencyRecentAgreement = {
  id: string;
  slug: string;
  title: string;
  status: ContractStatus;
  customerName: string;
  updatedAt: string;
  sentAt: string | null;
  daysWithClient: number | null;
};

export type AgencyOverviewPayload = {
  crm: {
    activeOpportunities: number;
    byStage: AgencyCrmStageCount[];
    recent: CrmOpportunity[];
  };
  revenue: {
    openPaymentLinks: number;
    draftPaymentLinks: number;
    paidLast30Days: number;
    /** Open sent/pending links unpaid for more than 7 days (by sent or created date). */
    openInvoicesStale7d: number;
    openInvoicesStale30d: number;
    pendingAgreements: number;
    /** Sent to client, no acceptance yet — waiting 14+ days. */
    agreementsStale14d: number;
    activeSubscriptions: number;
    recentPaymentLinks: AgencyRecentPaymentLink[];
    recentAgreements: AgencyRecentAgreement[];
  };
  growth: {
    triageLeads: number;
  };
  operations: {
    pendingApprovals: number;
    followUpsDue: number;
  };
  brand: {
    publishedBrands: number;
    portalMembers: number;
  };
  instagram: {
    status: InstagramOpsStatus;
    metrics: InstagramDeliveryMetrics;
  };
  integrations: {
    ingestSecretConfigured: boolean;
    services: IntegrationServiceStatus[];
    platformSessions: PlatformCredentialStatus[];
  };
  delivery: {
    dueSoon: AgencyDueMilestone[];
  };
  jobApplications: {
    stats: JobApplicationStats;
    recent: JobApplication[];
  };
};