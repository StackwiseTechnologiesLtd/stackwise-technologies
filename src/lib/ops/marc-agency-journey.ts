import {
  getAgencyProjectDetail,
  listAgencyProjects,
  listDueMilestones,
  updateAgencyProject,
  updateProjectMilestone,
} from "@/lib/agency/projects";
import { agencyProjectStatusLabels } from "@/lib/agency/types";
import { updateOpportunityStage } from "@/lib/crm/repository";
import { getCrmPipelineSummary } from "@/lib/crm/pipeline-summary";
import { crmStageLabels } from "@/lib/crm/types";
import { listContractEngagements } from "@/lib/db/contracts";
import { contractStatusLabel } from "@/lib/contracts/types";
import { pipelineStatuses, type PipelineStatus } from "@/lib/growth/types";
import type { AgencyProjectStatus } from "@/lib/agency/types";
import { findOpportunityByHint, findProjectByHint } from "@/lib/ops/marc-crm-resolve";

const REACH_STAGES: PipelineStatus[] = ["new", "reviewed", "outreach", "replied"];
const CLOSE_STAGES: PipelineStatus[] = ["booked"];

function sumStages(
  byStage: { stage: PipelineStatus; count: number }[],
  stages: PipelineStatus[],
): number {
  return byStage
    .filter((row) => stages.includes(row.stage))
    .reduce((sum, row) => sum + row.count, 0);
}

function formatDueChip(iso: string | Date | null | undefined): string {
  if (!iso) return "no date";
  const text = iso instanceof Date ? iso.toISOString() : String(iso);
  return text.slice(0, 10);
}

export async function formatMarcAgencyJourney(): Promise<string> {
  const [crm, projects, due, contracts] = await Promise.all([
    getCrmPipelineSummary(),
    listAgencyProjects({ limit: 50 }),
    listDueMilestones({ withinDays: 14, limit: 5 }),
    listContractEngagements(),
  ]);

  const lines: string[] = [
    "*Agency journey* — reach out → agreement → delivery",
  ];

  if (!crm) {
    lines.push("I can't read CRM right now. Check the database connection.");
    return lines.join("\n");
  }

  const close = sumStages(crm.byStage, CLOSE_STAGES);
  const won = crm.byStage.find((row) => row.stage === "won")?.count ?? 0;

  const reachBits = REACH_STAGES.map((stage) => {
    const count = crm.byStage.find((row) => row.stage === stage)?.count ?? 0;
    if (count === 0) return null;
    return `${crmStageLabels[stage]} ${count}`;
  }).filter(Boolean);

  lines.push(
    "",
    `*Reach* — ${reachBits.length ? reachBits.join(", ") : "none in flight"}`,
    `*Close* — Meeting booked ${close}`,
  );

  const agreementsOpen = contracts.filter((row) =>
    ["PENDING_REVIEW", "SENT", "FEEDBACK_RECEIVED"].includes(row.status),
  );
  if (agreementsOpen.length > 0) {
    const sample = agreementsOpen
      .slice(0, 3)
      .map((row) => `${row.companyName ?? row.customerName} (${contractStatusLabel(row.status)})`);
    lines.push(`*Agreements* — ${agreementsOpen.length} awaiting signature/review`);
    for (const bit of sample) lines.push(`• ${bit}`);
    lines.push("Open /admin/contracts · agreement sends still need Approvals.");
  } else {
    lines.push("*Agreements* — none waiting on client signature.");
  }

  const activeProjects = projects.filter((p) => p.status === "active" || p.status === "blocked");
  const planned = projects.filter((p) => p.status === "planned").length;
  const delivered = projects.filter((p) => p.status === "delivered").length;
  const blocked = projects.filter((p) => p.status === "blocked").length;

  lines.push(
    "",
    `*Delivery* — Won ${won} in CRM · ${activeProjects.length} active project${activeProjects.length === 1 ? "" : "s"}${blocked ? ` (${blocked} blocked)` : ""}${planned ? ` · ${planned} planned` : ""}${delivered ? ` · ${delivered} delivered` : ""}`,
  );

  if (due.length > 0) {
    lines.push("", "*Milestones due ≤14d*");
    for (const row of due) {
      lines.push(`• ${row.clientName} — ${row.title} (due ${formatDueChip(row.dueAt)})`);
    }
  }

  lines.push(
    "",
    "Say *move Acme to booked* or *mark Acme as won* (creates a project). *Set Acme project to delivered* · *complete next milestone for Acme*.",
    "Open /admin/crm and /admin/projects for the full boards.",
  );

  return lines.join("\n").trim();
}

export async function formatMarcDeliveryStatus(): Promise<string> {
  const [projects, due] = await Promise.all([
    listAgencyProjects({ limit: 20 }),
    listDueMilestones({ withinDays: 21, limit: 8 }),
  ]);

  const lines: string[] = ["*Delivery*"];
  const open = projects.filter((p) => !["archived", "delivered"].includes(p.status));

  if (open.length === 0) {
    lines.push("No active projects. Mark a CRM deal won or create one under /admin/projects.");
    return lines.join("\n");
  }

  lines.push("");
  for (const project of open.slice(0, 8)) {
    const status = agencyProjectStatusLabels[project.status];
    lines.push(`• *${project.clientName}* — ${project.title} (${status})`);
  }

  if (due.length > 0) {
    lines.push("", "*Due soon*");
    for (const row of due) {
      lines.push(`• ${row.title} — ${row.clientName} (${formatDueChip(row.dueAt)})`);
    }
  }

  lines.push("", "Open /admin/projects");
  return lines.join("\n").trim();
}

export async function marcMoveDealStage(
  hint: string | null,
  stage: PipelineStatus,
): Promise<string> {
  const target = await findOpportunityByHint(hint);
  if (!target) {
    return "I couldn't find that CRM deal. Say move Acme to outreach, mark John as booked, or set Acme deal to won.";
  }

  const detail = await updateOpportunityStage(target.id, stage);
  if (!detail) {
    return `I couldn't update *${target.label}*. Try again from /admin/crm.`;
  }

  const label = crmStageLabels[stage] ?? stage;
  const extras: string[] = [`*${detail.opportunity.name}* is now *${label}*.`];
  if (stage === "won") {
    extras.push("A delivery project was created or linked automatically.");
    extras.push("Open /admin/projects to add milestones.");
  }
  extras.push("Activity is on the CRM card.");
  return extras.join("\n");
}

export async function marcSetProjectStatus(
  hint: string | null,
  status: AgencyProjectStatus,
): Promise<string> {
  const target = await findProjectByHint(hint);
  if (!target) {
    return "I couldn't find that project. Say set Acme project to active or delivered.";
  }

  const updated = await updateAgencyProject(target.id, { status });
  if (!updated) {
    return `I couldn't update *${target.label}*. Open /admin/projects.`;
  }

  return `*${updated.clientName}* project is now *${agencyProjectStatusLabels[updated.status]}*.`;
}

export async function marcCompleteNextMilestone(hint: string | null): Promise<string> {
  const target = await findProjectByHint(hint);
  if (!target) {
    return "I couldn't find that project. Say complete next milestone for Acme.";
  }

  const detail = await getAgencyProjectDetail(target.id);
  if (!detail) {
    return "That project record is missing. Check /admin/projects.";
  }

  const next = detail.milestones.find((row) => !row.completedAt);
  if (!next) {
    return `*${detail.project.clientName}* has no open milestones. Add one in /admin/projects.`;
  }

  const done = await updateProjectMilestone(next.id, { completed: true });
  if (!done) {
    return "I couldn't mark that milestone complete.";
  }

  const remaining = detail.milestones.filter((row) => !row.completedAt && row.id !== next.id);
  const tail =
    remaining.length > 0
      ? `Next up: *${remaining[0]?.title ?? "milestone"}*.`
      : "All milestones on this project are complete.";
  return `Completed *${done.title}* for *${detail.project.clientName}*. ${tail}`;
}

/** For tests — bucket counts across the funnel. */
export function funnelReachCount(
  byStage: { stage: PipelineStatus; count: number }[],
): number {
  return sumStages(byStage, [...REACH_STAGES, ...CLOSE_STAGES]);
}
