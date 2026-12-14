export function approvalDecideUrl(
  siteBase: string,
  token: string,
  via: "email" | "slack",
): string {
  const root = siteBase.replace(/\/$/, "");
  return `${root}/approve/${token}?via=${via}`;
}

export function approvalActionHint(kind: string): string {
  if (kind === "contract_send") {
    return "Approving emails this draft to the client. Denying leaves it unsent.";
  }
  if (kind === "outreach_send") {
    return "Approving sends these outreach emails. Denying leaves them unsent.";
  }
  if (kind === "linkedin_reply") {
    return "Approving marks this LinkedIn message ready to paste and send manually. Denying leaves it unsent.";
  }
  return "Approving runs this action. Denying leaves it undone.";
}

export function slackApprovalText(input: {
  title: string;
  summary: string;
  decideUrl: string;
}): string {
  const summary = input.summary.trim().slice(0, 1500);
  return [`Approval needed: ${input.title}`, "", summary, "", `Decide: ${input.decideUrl}`].join(
    "\n",
  );
}

export function escapeApprovalHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function approvalSummaryHtml(summary: string): string {
  return escapeApprovalHtml(summary).replaceAll("\n", "<br />");
}

export function isSlackIncomingWebhook(url: string | undefined): boolean {
  const value = url?.trim() ?? "";
  return value.startsWith("https://hooks.slack.com/");
}
