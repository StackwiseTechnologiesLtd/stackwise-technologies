import type { AgencyProjectDetail } from "@/lib/agency/types";

export const SAMPLE_DELIVERY_PROJECT_IDS = {
  fullDetail: "22222222-2222-4222-8222-222222222201",
  lifecycle: "22222222-2222-4222-8222-222222222202",
} as const;

const DEMO_DELIVERY_PROJECT_IDS = new Set<string>(Object.values(SAMPLE_DELIVERY_PROJECT_IDS));

export function isDemoDeliveryProjectId(id: string | null | undefined): boolean {
  if (!id) return false;
  return DEMO_DELIVERY_PROJECT_IDS.has(id);
}

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(12, 0, 0, 0);
  return d.toISOString();
}

function isoDaysAgo(days: number): string {
  return isoDaysFromNow(-days);
}

/** Active build — mixed milestone states, assignee, and linked IDs for admin UI demos. */
export function sampleDeliveryProjectFullDetail(): AgencyProjectDetail {
  const projectId = SAMPLE_DELIVERY_PROJECT_IDS.fullDetail;
  return {
    project: {
      id: projectId,
      title: "Acme Corp — B2B portal & design system",
      clientName: "Acme Corp",
      status: "active",
      crmOpportunityId: "33333333-3333-4333-8333-333333333301",
      contractEngagementId: null,
      paymentLinkId: null,
      assigneeEmail: "hello@stackwisetechnologies.com",
      createdAt: isoDaysAgo(42),
      updatedAt: isoDaysAgo(1),
    },
    milestones: [
      {
        id: `${projectId}-m1`,
        projectId,
        title: "Discovery workshop & success metrics",
        dueAt: isoDaysAgo(35),
        completedAt: isoDaysAgo(34),
        sortOrder: 0,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(34),
      },
      {
        id: `${projectId}-m2`,
        projectId,
        title: "Information architecture & Figma foundations",
        dueAt: isoDaysAgo(21),
        completedAt: isoDaysAgo(20),
        sortOrder: 1,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(20),
      },
      {
        id: `${projectId}-m3`,
        projectId,
        title: "Auth, roles, and admin shell",
        dueAt: isoDaysAgo(7),
        completedAt: isoDaysAgo(6),
        sortOrder: 2,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(6),
      },
      {
        id: `${projectId}-m4`,
        projectId,
        title: "Client dashboard MVP",
        dueAt: isoDaysFromNow(5),
        completedAt: null,
        sortOrder: 3,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(2),
      },
      {
        id: `${projectId}-m5`,
        projectId,
        title: "Billing integration (KPay + receipts)",
        dueAt: isoDaysFromNow(18),
        completedAt: null,
        sortOrder: 4,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(2),
      },
      {
        id: `${projectId}-m6`,
        projectId,
        title: "UAT & accessibility pass",
        dueAt: isoDaysFromNow(32),
        completedAt: null,
        sortOrder: 5,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(2),
      },
      {
        id: `${projectId}-m7`,
        projectId,
        title: "Production launch & handover",
        dueAt: isoDaysFromNow(45),
        completedAt: null,
        sortOrder: 6,
        createdAt: isoDaysAgo(42),
        updatedAt: isoDaysAgo(2),
      },
    ],
  };
}

/** Delivered project — every milestone complete (start → finish narrative). */
export function sampleDeliveryProjectLifecycle(): AgencyProjectDetail {
  const projectId = SAMPLE_DELIVERY_PROJECT_IDS.lifecycle;
  return {
    project: {
      id: projectId,
      title: "Northwind Studio — marketing site relaunch",
      clientName: "Northwind Studio",
      status: "delivered",
      crmOpportunityId: null,
      contractEngagementId: null,
      paymentLinkId: null,
      assigneeEmail: "hello@stackwisetechnologies.com",
      createdAt: isoDaysAgo(120),
      updatedAt: isoDaysAgo(14),
    },
    milestones: [
      {
        id: `${projectId}-m1`,
        projectId,
        title: "Kickoff & sitemap",
        dueAt: isoDaysAgo(112),
        completedAt: isoDaysAgo(111),
        sortOrder: 0,
        createdAt: isoDaysAgo(120),
        updatedAt: isoDaysAgo(111),
      },
      {
        id: `${projectId}-m2`,
        projectId,
        title: "Visual design sign-off",
        dueAt: isoDaysAgo(95),
        completedAt: isoDaysAgo(94),
        sortOrder: 1,
        createdAt: isoDaysAgo(120),
        updatedAt: isoDaysAgo(94),
      },
      {
        id: `${projectId}-m3`,
        projectId,
        title: "CMS & page templates",
        dueAt: isoDaysAgo(70),
        completedAt: isoDaysAgo(68),
        sortOrder: 2,
        createdAt: isoDaysAgo(120),
        updatedAt: isoDaysAgo(68),
      },
      {
        id: `${projectId}-m4`,
        projectId,
        title: "Performance & SEO hardening",
        dueAt: isoDaysAgo(45),
        completedAt: isoDaysAgo(44),
        sortOrder: 3,
        createdAt: isoDaysAgo(120),
        updatedAt: isoDaysAgo(44),
      },
      {
        id: `${projectId}-m5`,
        projectId,
        title: "UAT fixes",
        dueAt: isoDaysAgo(28),
        completedAt: isoDaysAgo(27),
        sortOrder: 4,
        createdAt: isoDaysAgo(120),
        updatedAt: isoDaysAgo(27),
      },
      {
        id: `${projectId}-m6`,
        projectId,
        title: "Launch & 30-day hypercare",
        dueAt: isoDaysAgo(14),
        completedAt: isoDaysAgo(14),
        sortOrder: 5,
        createdAt: isoDaysAgo(120),
        updatedAt: isoDaysAgo(14),
      },
    ],
  };
}

export const deliveryProjectSampleCatalog = [
  {
    key: "full-detail" as const,
    label: "Full detail (in flight)",
    description:
      "Active portal build with CRM link, assignee, and seven milestones across done, due soon, and later phases.",
    build: sampleDeliveryProjectFullDetail,
    seedClientEmail: "client@acme.example",
  },
  {
    key: "lifecycle" as const,
    label: "Start to finish (delivered)",
    description:
      "Delivered website relaunch with six completed milestones — use this to show clients the full journey.",
    build: sampleDeliveryProjectLifecycle,
    seedClientEmail: "amina@northwind.example",
  },
];