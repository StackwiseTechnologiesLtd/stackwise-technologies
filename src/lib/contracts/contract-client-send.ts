import { getContractEngagementById, saveContractEngagement } from "@/lib/db/contracts";
import { sendContractClientEmail } from "@/lib/emails/contracts";
import { validateRecipientEmail } from "@/lib/growth/recipient-email";
import { ensureSchema } from "@/lib/db/ensure-schema";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import type { ContractEngagement, ContractStatus } from "@/lib/contracts/types";
import { defaultMilestonesFromBrief } from "@/lib/contracts/milestones";

const SENDABLE_STATUSES: ContractStatus[] = ["PENDING_REVIEW", "FEEDBACK_RECEIVED"];

async function claimContractClientSend(contractId: string): Promise<boolean> {
  if (!isDatabaseConfigured()) return true;
  await ensureSchema();
  const sql = getSql();
  const rows = asRows<{ id: string }>(
    await sql`
      UPDATE contract_engagements
      SET
        sent_at = NOW(),
        status = 'SENT',
        updated_at = NOW()
      WHERE id = ${contractId}::uuid
        AND sent_at IS NULL
        AND status IN ('PENDING_REVIEW', 'FEEDBACK_RECEIVED')
        AND length(trim(body_markdown)) > 0
      RETURNING id
    `,
  );
  if (rows.length > 0) return true;
  return false;
}

async function rollbackContractClientSendClaim(
  contractId: string,
  previousStatus: ContractStatus,
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  await ensureSchema();
  const sql = getSql();
  await sql`
    UPDATE contract_engagements
    SET
      sent_at = NULL,
      status = ${previousStatus},
      updated_at = NOW()
    WHERE id = ${contractId}::uuid
      AND sent_at >= NOW() - INTERVAL '2 minutes'
      AND status = 'SENT'
  `;
}

export async function sendValidatedContractToClient(
  id: string,
): Promise<ContractEngagement> {
  const engagement = await getContractEngagementById(id);
  if (!engagement) {
    throw new Error("Contract not found");
  }
  if (engagement.status === "SENT" || engagement.sentAt) {
    return engagement;
  }
  if (!SENDABLE_STATUSES.includes(engagement.status)) {
    throw new Error("Contract is not ready to send");
  }
  if (!engagement.bodyMarkdown.trim()) {
    throw new Error("Contract body is empty");
  }

  const deliverable = await validateRecipientEmail(engagement.customerEmail);
  if (!deliverable.ok) {
    throw new Error(deliverable.reason ?? "Invalid client email");
  }

  const previousStatus = engagement.status;
  const claimed = await claimContractClientSend(id);
  if (!claimed) {
    const current = await getContractEngagementById(id);
    if (current && (current.status === "SENT" || current.sentAt)) {
      return current;
    }
    throw new Error(
      "Agreement email already sending — wait a moment before retrying",
    );
  }

  try {
    await sendContractClientEmail(engagement);
  } catch (error) {
    await rollbackContractClientSendClaim(id, previousStatus);
    throw error;
  }

  const updated: ContractEngagement = {
    ...engagement,
    status: "SENT",
    sentAt: Date.now(),
    milestones:
      engagement.milestones.length > 0
        ? engagement.milestones
        : defaultMilestonesFromBrief(engagement.servicesBrief),
    progressHeadline:
      engagement.progressHeadline ??
      `Review and accept your ${engagement.reference} agreement`,
    updatedAt: Date.now(),
  };
  await saveContractEngagement(updated);
  return updated;
}