import type { ReactNode } from "react";
import { approvalActionHint } from "@/lib/ops/approval-message";
import { isApprovalToken } from "@/lib/ops/approval-token";
import { getApprovalByToken, type ApprovalStatus } from "@/lib/ops/approvals";

export const dynamic = "force-dynamic";

function statusLine(status: ApprovalStatus, resultNote: string | null, errorMessage: string | null) {
  if (status === "approved") return resultNote || "Approved. The action has run.";
  if (status === "denied") return "Denied. Nothing was sent.";
  if (status === "failed") return errorMessage || "The action failed after approval.";
  if (status === "expired") return "This link has expired. Ask for a new one from the latest draft.";
  if (status === "superseded") {
    return "A newer request replaced this link. Use the latest email or Slack message.";
  }
  if (status === "running") return "This action is running.";
  return null;
}

export default async function ApprovePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ via?: string }>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const via = query.via === "slack" ? "slack" : "email";

  if (!isApprovalToken(token)) {
    return <ApprovalCard title="Link not valid" body="This approval link is not valid." />;
  }

  let approval = null;
  try {
    approval = await getApprovalByToken(token);
  } catch {
    return (
      <ApprovalCard
        title="Approvals unavailable"
        body="The approval store is not ready. Apply the latest database migration and try the link again."
      />
    );
  }

  if (!approval) {
    return <ApprovalCard title="Link not valid" body="This approval link is not valid." />;
  }

  const settled = statusLine(approval.status, approval.resultNote, approval.errorMessage);

  return (
    <ApprovalCard title={approval.title} body={settled}>
      {approval.status === "pending" ? (
        <>
          <p className="text-sm leading-relaxed text-muted">{approvalActionHint(approval.kind)}</p>
          <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-panel p-4 text-sm leading-relaxed text-foreground">
            {approval.summary}
          </pre>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <form action="/api/ops/approvals/decide" method="post" className="sm:flex-1">
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="via" value={via} />
              <input type="hidden" name="decision" value="approve" />
              <button
                type="submit"
                className="min-h-11 w-full rounded-md bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Approve and send
              </button>
            </form>
            <form action="/api/ops/approvals/decide" method="post" className="sm:flex-1">
              <input type="hidden" name="token" value={token} />
              <input type="hidden" name="via" value={via} />
              <input type="hidden" name="decision" value="deny" />
              <button
                type="submit"
                className="min-h-11 w-full rounded-md border border-line bg-panel px-4 text-sm font-semibold text-foreground hover:bg-panel-hover"
              >
                Deny
              </button>
            </form>
          </div>
        </>
      ) : null}
    </ApprovalCard>
  );
}

function ApprovalCard({
  title,
  body,
  children,
}: {
  title: string;
  body: string | null;
  children?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-panel p-6 sm:p-8">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Stackwise</p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">{title}</h1>
      {body ? <p className="mt-3 text-sm leading-relaxed text-muted">{body}</p> : null}
      {children}
    </section>
  );
}
