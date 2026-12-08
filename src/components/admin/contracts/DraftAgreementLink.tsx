"use client";

import Link from "next/link";
import { newContractHref } from "@/lib/contracts/new-contract-url";

export function DraftAgreementLink({
  name,
  email,
  company,
  brief,
  leadId,
  className = "text-xs font-medium text-accent hover:underline",
  requireEmail = false,
}: {
  name: string;
  email?: string | null;
  company?: string | null;
  brief?: string | null;
  leadId?: string | null;
  className?: string;
  requireEmail?: boolean;
}) {
  if (requireEmail && !email?.trim()) {
    return (
      <span className="text-xs text-muted" title="Add an email on the person record first">
        Draft agreement (needs email)
      </span>
    );
  }

  return (
    <Link
      href={newContractHref({ name, email, company, brief, leadId })}
      className={className}
    >
      Draft agreement with AI →
    </Link>
  );
}