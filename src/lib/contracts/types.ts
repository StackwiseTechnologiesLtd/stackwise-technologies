import {
  parseMilestones,
  type ContractMilestone,
} from "@/lib/contracts/milestones";

export const CONTRACT_DOCUMENT_KINDS = [
  "sow",
  "msa",
  "nda",
  "maintenance",
  "combined",
] as const;

export type ContractDocumentKind = (typeof CONTRACT_DOCUMENT_KINDS)[number];

export const CONTRACT_STATUSES = [
  "GENERATING",
  "GENERATION_FAILED",
  "PENDING_REVIEW",
  "SENT",
  "FEEDBACK_RECEIVED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
] as const;

export type ContractStatus = (typeof CONTRACT_STATUSES)[number];

export const CONTRACT_DELIVERY_PHASES = ["agreement", "active", "complete"] as const;
export type ContractDeliveryPhase = (typeof CONTRACT_DELIVERY_PHASES)[number];


export type ContractEngagement = {
  id: string;
  slug: string;
  reference: string;
  title: string;
  documentKind: ContractDocumentKind;
  customerName: string;
  customerEmail: string;
  companyName: string | null;
  leadId: string | null;
  servicesBrief: string;
  commercialNotes: string | null;
  bodyMarkdown: string;
  status: ContractStatus;
  generationError: string | null;
  clientFeedback: string | null;
  clientFeedbackAt: number | null;
  sentAt: number | null;
  acceptedAt: number | null;
  acceptedByName: string | null;
  deliveryPhase: ContractDeliveryPhase;
  progressHeadline: string | null;
  progressDetail: string | null;
  milestones: ContractMilestone[];
  documents: ContractFile[];
  createdAt: number;
  updatedAt: number;
};

export const CONTRACT_FILE_KINDS = ["pdf", "sheet", "slides", "csv", "text"] as const;
export type ContractFileKind = (typeof CONTRACT_FILE_KINDS)[number];

export type ContractFile = {
  id: string;
  name: string;
  kind: ContractFileKind;
  detail: string;
  createdAt: number;
  note: string | null;
};

export function isContractPortalPublic(status: ContractStatus): boolean {
  return (
    status === "SENT" ||
    status === "FEEDBACK_RECEIVED" ||
    status === "ACCEPTED" ||
    status === "IN_PROGRESS" ||
    status === "COMPLETED"
  );
}

export type ContractEngagementRow = {
  id: string;
  slug: string;
  reference: string;
  title: string;
  document_kind: string;
  customer_name: string;
  customer_email: string;
  company_name: string | null;
  lead_id: string | null;
  services_brief: string;
  commercial_notes: string | null;
  body_markdown: string;
  status: string;
  generation_error: string | null;
  client_feedback: string | null;
  client_feedback_at: string | null;
  sent_at: string | null;
  accepted_at?: string | null;
  accepted_by_name?: string | null;
  delivery_phase?: string | null;
  progress_headline?: string | null;
  progress_detail?: string | null;
  milestones?: unknown;
  documents?: unknown;
  created_at: string;
  updated_at: string;
};

export function parseContractFiles(raw: unknown): ContractFile[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name.trim() : "";
    const id = typeof row.id === "string" ? row.id : "";
    if (!name || !id) return [];
    const kind = row.kind;
    const validKind =
      kind === "pdf" || kind === "sheet" || kind === "slides" || kind === "csv" || kind === "text"
        ? kind
        : "text";
    const createdAt =
      typeof row.createdAt === "number"
        ? row.createdAt
        : typeof row.createdAt === "string"
          ? new Date(row.createdAt).getTime()
          : Date.now();
    return [
      {
        id,
        name,
        kind: validKind,
        detail: typeof row.detail === "string" && row.detail.trim() ? row.detail.trim() : "File",
        createdAt: Number.isNaN(createdAt) ? Date.now() : createdAt,
        note: typeof row.note === "string" ? row.note : null,
      },
    ];
  });
}

export function rowToContractEngagement(
  row: ContractEngagementRow,
): ContractEngagement {
  return {
    id: row.id,
    slug: row.slug,
    reference: row.reference,
    title: row.title,
    documentKind: row.document_kind as ContractDocumentKind,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    companyName: row.company_name,
    leadId: row.lead_id,
    servicesBrief: row.services_brief,
    commercialNotes: row.commercial_notes,
    bodyMarkdown: row.body_markdown,
    status: row.status as ContractStatus,
    generationError: row.generation_error,
    clientFeedback: row.client_feedback,
    clientFeedbackAt: row.client_feedback_at
      ? new Date(row.client_feedback_at).getTime()
      : null,
    sentAt: row.sent_at ? new Date(row.sent_at).getTime() : null,
    acceptedAt: row.accepted_at ? new Date(row.accepted_at).getTime() : null,
    acceptedByName: row.accepted_by_name ?? null,
    deliveryPhase: (row.delivery_phase === "active" || row.delivery_phase === "complete"
      ? row.delivery_phase
      : "agreement") as ContractDeliveryPhase,
    progressHeadline: row.progress_headline ?? null,
    progressDetail: row.progress_detail ?? null,
    milestones: parseMilestones(
      row.milestones == null
        ? []
        : typeof row.milestones === "string"
          ? JSON.parse(row.milestones)
          : row.milestones,
    ),
    documents: parseContractFiles(
      row.documents == null
        ? []
        : typeof row.documents === "string"
          ? JSON.parse(row.documents)
          : row.documents,
    ),
    createdAt: new Date(row.created_at).getTime(),
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

export function contractDocumentKindLabel(kind: ContractDocumentKind): string {
  switch (kind) {
    case "sow":
      return "Statement of Work";
    case "msa":
      return "Master Services Agreement";
    case "nda":
      return "Non-Disclosure Agreement";
    case "maintenance":
      return "Maintenance & Support Agreement";
    case "combined":
      return "MSA + Statement of Work";
    default:
      return kind;
  }
}

/** Compact label for document letterhead (narrow layouts). */
export function contractDocumentKindHeaderLabel(kind: ContractDocumentKind): string {
  switch (kind) {
    case "sow":
      return "SOW";
    case "msa":
      return "MSA";
    case "nda":
      return "NDA";
    case "maintenance":
      return "MAINTENANCE";
    case "combined":
      return "MSA + SOW";
    default:
      return String(kind).toUpperCase();
  }
}

export type ContractBucket = "active" | "awaiting" | "draft" | "ended";

export function contractBucket(status: ContractStatus): ContractBucket {
  switch (status) {
    case "ACCEPTED":
    case "IN_PROGRESS":
      return "active";
    case "SENT":
    case "FEEDBACK_RECEIVED":
      return "awaiting";
    case "COMPLETED":
      return "ended";
    default:
      return "draft";
  }
}

export function contractStatusLabel(status: ContractStatus): string {
  switch (status) {
    case "GENERATING":
      return "Generating";
    case "GENERATION_FAILED":
      return "Generation failed";
    case "PENDING_REVIEW":
      return "Pending your review";
    case "SENT":
      return "Sent to client";
    case "FEEDBACK_RECEIVED":
      return "Client feedback";
    case "ACCEPTED":
      return "Accepted";
    case "IN_PROGRESS":
      return "In progress";
    case "COMPLETED":
      return "Completed";
    default:
      return status;
  }
}

export function contractDeliveryPhaseLabel(phase: ContractDeliveryPhase): string {
  switch (phase) {
    case "agreement":
      return "Agreement";
    case "active":
      return "Delivery";
    case "complete":
      return "Complete";
    default:
      return phase;
  }
}
