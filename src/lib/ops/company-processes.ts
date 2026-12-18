/** Every recurring company process and who runs it. Client-visible sends stay on Approvals. */

export const companyLanes = ["sell", "close", "deliver", "collect", "operate"] as const;

export type CompanyLane = (typeof companyLanes)[number];

/** `runs` — Worker or Marc writes internal state. `drafts` — queued until an admin yes. `you` — a person still does the step. */
export const companyGates = ["runs", "drafts", "you"] as const;

export type CompanyGate = (typeof companyGates)[number];

export type CompanyProcess = {
  id: string;
  lane: CompanyLane;
  name: string;
  gate: CompanyGate;
  when: string;
  href: string;
  hrefLabel: string;
};

export const companyLaneLabels: Record<CompanyLane, string> = {
  sell: "Sell",
  close: "Close",
  deliver: "Deliver",
  collect: "Collect",
  operate: "Operate",
};

export const companyGateLabels: Record<CompanyGate, string> = {
  runs: "Runs itself",
  drafts: "Drafts, you send",
  you: "You do this",
};

export const COMPANY_PROCESSES: CompanyProcess[] = [
  {
    id: "outreach-drafts",
    lane: "sell",
    name: "Morning outreach drafts",
    gate: "drafts",
    when: "Once a day after 08:00 — 3–5 emails land on Approvals. Nothing sends.",
    href: "/admin/growth/outreach",
    hrefLabel: "Outreach",
  },
  {
    id: "follow-up-bumps",
    lane: "sell",
    name: "Follow-up bumps",
    gate: "drafts",
    when: "Due leads get a short bump on Approvals. Marc can queue them from Slack or admin chat.",
    href: "/admin/approvals",
    hrefLabel: "Approvals",
  },
  {
    id: "promote-crm",
    lane: "sell",
    name: "Promote a fit lead into CRM",
    gate: "runs",
    when: "Ask Marc to promote the top fit (or top 3). He writes the opportunity; he does not email the lead.",
    href: "/admin/crm",
    hrefLabel: "CRM",
  },
  {
    id: "signal-harvest",
    lane: "sell",
    name: "LinkedIn and X harvest",
    gate: "you",
    when: "The machine with Growth cookies runs harvest. New social harvest tools stay paused.",
    href: "/admin/growth/inbox",
    hrefLabel: "Inbox",
  },
  {
    id: "instagram-campaigns",
    lane: "sell",
    name: "Instagram campaigns",
    gate: "you",
    when: "Live campaigns stay in the Instagram workspace. Marc reads inbox status; he does not change a live campaign.",
    href: "/admin/instagram",
    hrefLabel: "Instagram",
  },
  {
    id: "crm-stage",
    lane: "close",
    name: "Move a deal stage",
    gate: "runs",
    when: "Marc or the board can move a deal (booked, won, lost). Won starts a delivery project.",
    href: "/admin/crm",
    hrefLabel: "Pipeline",
  },
  {
    id: "agreement-send",
    lane: "close",
    name: "Send an agreement",
    gate: "drafts",
    when: "The send sits on Approvals until an admin says yes.",
    href: "/admin/contracts",
    hrefLabel: "Agreements",
  },
  {
    id: "price-scope",
    lane: "close",
    name: "Price or change scope",
    gate: "you",
    when: "Marc does not invent a number or rewrite a signed scope.",
    href: "/admin/contracts",
    hrefLabel: "Agreements",
  },
  {
    id: "won-project",
    lane: "deliver",
    name: "Won deal becomes a project",
    gate: "runs",
    when: "Marking a CRM deal won creates the delivery project and starter milestones. Referral wins can be created without CRM.",
    href: "/admin/projects",
    hrefLabel: "Projects",
  },
  {
    id: "milestone-email",
    lane: "deliver",
    name: "Milestone finished → client email",
    gate: "runs",
    when: "Completing a milestone emails every active portal invite with a link to the delivery page. No invite means no email.",
    href: "/admin/projects",
    hrefLabel: "Projects",
  },
  {
    id: "portal-invite",
    lane: "deliver",
    name: "Invite the client to the portal",
    gate: "you",
    when: "Send the portal invite from the project before milestone emails have someone to reach.",
    href: "/admin/projects",
    hrefLabel: "Projects",
  },
  {
    id: "invoice-reminders",
    lane: "collect",
    name: "Open invoice reminders",
    gate: "runs",
    when: "When AGENCY_REMINDER_CRON is on, stale open invoices email the client and a summary goes to owners.",
    href: "/admin/payment-links",
    hrefLabel: "Payment links",
  },
  {
    id: "payment-receipt",
    lane: "collect",
    name: "Paid checkout receipt",
    gate: "runs",
    when: "A successful pay URL records the payment and shows the receipt. Creating the link is still an admin step.",
    href: "/admin/payment-links",
    hrefLabel: "Payment links",
  },
  {
    id: "standup",
    lane: "operate",
    name: "Morning standup",
    gate: "runs",
    when: "After 08:00 in TIMEZONE, Slack gets the day’s numbers and pulse. One post per day.",
    href: "/admin/overview",
    hrefLabel: "Overview",
  },
  {
    id: "operator-brief",
    lane: "operate",
    name: "Operator brief",
    gate: "runs",
    when: "Same morning window. Full company brief in ops Slack — same as asking Marc what to work on.",
    href: "/admin",
    hrefLabel: "Marc",
  },
  {
    id: "content-digest",
    lane: "operate",
    name: "Content digest",
    gate: "runs",
    when: "Daily email and Slack for today’s posts, work in progress, and missed slots to recycle.",
    href: "/admin/notifications",
    hrefLabel: "Notifications",
  },
  {
    id: "agency-alerts",
    lane: "operate",
    name: "Attention email",
    gate: "runs",
    when: "After 08:00, when AGENCY_ALERT_EMAILS is set and Overview has open items.",
    href: "/admin/overview",
    hrefLabel: "Overview",
  },
  {
    id: "approval-ping",
    lane: "operate",
    name: "Pending approval ping",
    gate: "runs",
    when: "Marc’s loop announces drafts waiting on Approvals. Sending still needs a yes.",
    href: "/admin/approvals",
    hrefLabel: "Approvals",
  },
];

export function companyProcessesByLane(lane: CompanyLane): CompanyProcess[] {
  return COMPANY_PROCESSES.filter((process) => process.lane === lane);
}
