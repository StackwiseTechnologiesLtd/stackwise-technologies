"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ContractEngagementOpsPanel } from "@/components/admin/ContractEngagementOpsPanel";
import { ContractReviewPanel } from "@/components/admin/ContractReviewPanel";
import { ContractStatusBadge } from "@/components/admin/ContractStatusBadge";
import { ClientContractDocumentPreview } from "@/components/contracts/ClientContractDocumentPreview";
import { ContractMarkdownBody } from "@/components/contracts/ContractMarkdownBody";
import {
  contractDeliveryPhaseLabel,
  contractDocumentKindLabel,
  contractStatusLabel,
  isContractPortalPublic,
  type ContractEngagement,
} from "@/lib/contracts/types";
import { formatDate } from "@/lib/format-datetime";
import { formatMoney } from "@/lib/currency";
import type { PaymentLink } from "@/lib/payments/types";

type Neighbor = { id: string; reference: string } | null;

const FAVORITES_KEY = "agreement-favorites";

export function ContractRecord({
  engagement,
  paymentLinks,
  clientUrl,
  previous,
  next,
}: {
  engagement: ContractEngagement;
  paymentLinks: PaymentLink[];
  clientUrl: string;
  previous: Neighbor;
  next: Neighbor;
}) {
  const [side, setSide] = useState<"details" | "terms">("details");
  const [main, setMain] = useState<"overview" | "document" | "payments" | "delivery">("overview");
  const [briefOpen, setBriefOpen] = useState(false);
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(FAVORITES_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      setFavorite(ids.includes(engagement.id));
    } catch {
      setFavorite(false);
    }
  }, [engagement.id]);

  function toggleFavorite() {
    setFavorite((current) => {
      const nextValue = !current;
      try {
        const raw = sessionStorage.getItem(FAVORITES_KEY);
        const ids = new Set(raw ? (JSON.parse(raw) as string[]) : []);
        if (nextValue) ids.add(engagement.id);
        else ids.delete(engagement.id);
        sessionStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids]));
      } catch {
        /* session storage can be unavailable */
      }
      return nextValue;
    });
  }

  const inReview =
    engagement.status === "PENDING_REVIEW" ||
    engagement.status === "FEEDBACK_RECEIVED" ||
    engagement.status === "GENERATION_FAILED";
  const portalPublic = isContractPortalPublic(engagement.status);
  const paid = paymentLinks.filter((link) => link.status === "PAID");
  const open = paymentLinks.filter((link) => link.status === "SENT" || link.status === "PENDING" || link.status === "DRAFT");

  const currency = paymentLinks[0]?.currency ?? "USD";
  const previewPayments = paymentLinks.slice(0, 4);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <Link
          href="/admin/contracts"
          aria-label="Close agreement"
          className="grid size-8 place-items-center rounded-lg text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Link>
        {previous ? (
          <Link href={`/admin/contracts/${previous.id}`} aria-label="Previous agreement" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 6 9 12l6 6" />
            </svg>
          </Link>
        ) : (
          <span className="grid size-8 place-items-center text-muted/30" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 6 9 12l6 6" />
            </svg>
          </span>
        )}
        {next ? (
          <Link href={`/admin/contracts/${next.id}`} aria-label="Next agreement" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </Link>
        ) : (
          <span className="grid size-8 place-items-center text-muted/30" aria-hidden>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </span>
        )}
        <p className="min-w-0 truncate pl-1 text-muted">
          Agreements / <span className="text-foreground">{engagement.reference}</span>
          {engagement.title ? ` · ${engagement.title}` : ""}
        </p>
      </div>

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
            {contractDocumentKindLabel(engagement.documentKind)}
          </p>
          <h1 className="mt-1 text-lg font-medium leading-snug">{engagement.title || "Untitled agreement"}</h1>
          <p className="mt-1 font-mono text-xs text-muted">{engagement.reference}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <a
              href={`mailto:${engagement.customerEmail}?subject=${encodeURIComponent(engagement.reference)}`}
              className="rounded-lg border border-[var(--admin-border)] px-2 py-1 text-xs hover:bg-[var(--admin-surface-hover)]"
            >
              Email client
            </a>
            {portalPublic ? (
              <a
                href={clientUrl}
                className="rounded-lg border border-[var(--admin-border)] px-2 py-1 text-xs hover:bg-[var(--admin-surface-hover)]"
              >
                Client link
              </a>
            ) : null}
            <button
              type="button"
              className="rounded-lg border border-[var(--admin-border)] px-2 py-1 text-xs hover:bg-[var(--admin-surface-hover)]"
              aria-pressed={briefOpen}
              onClick={() => setBriefOpen((open) => !open)}
            >
              Brief
            </button>
            <button
              type="button"
              className={`rounded-lg border px-2 py-1 text-xs hover:bg-[var(--admin-surface-hover)] ${favorite ? "border-[var(--accent)] text-foreground" : "border-[var(--admin-border)]"}`}
              aria-pressed={favorite}
              onClick={toggleFavorite}
            >
              {favorite ? "Favorited" : "Favorite"}
            </button>
          </div>
          {briefOpen ? (
            <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-muted">
              {engagement.servicesBrief || "No brief on this agreement."}
              {engagement.commercialNotes ? `\n\n${engagement.commercialNotes}` : ""}
            </p>
          ) : null}

          <div className="mt-4 flex gap-3 border-b border-[var(--admin-border)]" role="tablist">
            <SideTab current={side} id="details" onSelect={setSide}>
              Details
            </SideTab>
            <SideTab current={side} id="terms" onSelect={setSide}>
              Terms
            </SideTab>
          </div>

          {side === "details" ? (
            <dl className="mt-1">
              <Field label="Customer">{engagement.customerName}</Field>
              <Field label="Company">{engagement.companyName || "—"}</Field>
              <Field label="Email">{engagement.customerEmail}</Field>
              <Field label="Status">
                <ContractStatusBadge status={engagement.status} />
              </Field>
              <Field label="Type">{contractDocumentKindLabel(engagement.documentKind)}</Field>
              <Field label="Phase">{contractDeliveryPhaseLabel(engagement.deliveryPhase)}</Field>
              <Field label="Sent">{engagement.sentAt ? formatDate(engagement.sentAt) : "Not sent"}</Field>
              <Field label="Accepted">
                {engagement.acceptedAt
                  ? `${formatDate(engagement.acceptedAt)}${engagement.acceptedByName ? ` · ${engagement.acceptedByName}` : ""}`
                  : "Not accepted"}
              </Field>
            </dl>
          ) : (
            <div className="mt-3 max-h-[28rem] overflow-y-auto rounded-lg bg-white p-3">
              {engagement.bodyMarkdown.trim() ? (
                <ContractMarkdownBody markdown={engagement.bodyMarkdown} />
              ) : (
                <p className="text-sm text-slate-500">No terms drafted yet.</p>
              )}
            </div>
          )}
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap gap-1 border-b border-[var(--admin-border)]" role="tablist">
            <MainTab current={main} id="overview" onSelect={setMain}>
              Overview
            </MainTab>
            <MainTab current={main} id="document" onSelect={setMain}>
              Document
            </MainTab>
            <MainTab current={main} id="payments" onSelect={setMain}>
              Payments {paymentLinks.length}
            </MainTab>
            <MainTab current={main} id="delivery" onSelect={setMain}>
              Delivery
            </MainTab>
          </div>

          {main === "overview" ? (
            <div className="mt-4">
              <h2 className="text-sm font-medium">Overview</h2>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <Metric
                  label="Paid"
                  value={moneyTotal(paid, currency)}
                  pill={paid.length === 1 ? "1 paid" : `${paid.length} paid`}
                  caption="Collected on payment links tied to this agreement."
                />
                <Metric
                  label="Outstanding"
                  value={moneyTotal(open, currency)}
                  pill={open.length === 0 ? "All paid" : `${open.length} open`}
                  caption="Drafts and sent links the client has not paid yet."
                />
                <Metric
                  label="Status"
                  value={contractStatusLabel(engagement.status)}
                  pill={contractDeliveryPhaseLabel(engagement.deliveryPhase)}
                  caption={engagement.progressHeadline || "Where this agreement stands."}
                />
                <Metric
                  label="Updated"
                  value={formatDate(engagement.updatedAt)}
                  caption={`Created ${formatDate(engagement.createdAt)}`}
                />
              </div>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-medium">Payments</h3>
                    {paymentLinks.length > 0 ? (
                      <button type="button" className="text-xs text-muted hover:text-foreground" onClick={() => setMain("payments")}>
                        View all
                      </button>
                    ) : null}
                  </div>
                  {previewPayments.length === 0 ? (
                    <p className="mt-4 text-sm text-muted">No payment links on this agreement.</p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {previewPayments.map((link) => (
                        <li key={link.id}>
                          <Link href={`/admin/payment-links/${link.id}`} className="flex items-start justify-between gap-3 rounded-lg hover:bg-[var(--admin-surface-hover)]">
                            <span>
                              <span className="block text-sm font-medium">{formatMoney(link.amountLocal, link.currency)}</span>
                              <span className="mt-0.5 block text-xs text-muted">
                                {link.invoiceNumber}
                                {" · "}
                                {formatDate(link.paidAt ?? link.sentAt ?? link.createdAt)}
                              </span>
                            </span>
                            <PaymentPill status={link.status} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-medium">Milestones</h3>
                    <button type="button" className="text-xs text-muted hover:text-foreground" onClick={() => setMain("delivery")}>
                      Delivery
                    </button>
                  </div>
                  {engagement.milestones.length === 0 ? (
                    <p className="mt-4 text-sm text-muted">No milestones yet.</p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {engagement.milestones.map((milestone) => (
                        <li key={milestone.id} className="flex items-start justify-between gap-3">
                          <span>
                            <span className="block text-sm">{milestone.title}</span>
                            {milestone.note ? <span className="mt-0.5 block text-xs text-muted">{milestone.note}</span> : null}
                          </span>
                          <span className="shrink-0 text-xs text-muted">{milestoneLabel(milestone.status)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {engagement.progressDetail ? (
                    <p className="mt-4 border-t border-[var(--admin-border)] pt-3 text-xs leading-relaxed text-muted">
                      {engagement.progressDetail}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          {main === "document" ? (
            <div className="mt-4">
              {engagement.status === "GENERATING" ? (
                <p className="text-sm text-muted">Generating the draft. Refresh in a moment.</p>
              ) : null}
              {inReview ? <ContractReviewPanel engagement={engagement} /> : null}
              {!inReview && engagement.status !== "GENERATING" && engagement.bodyMarkdown.trim() ? (
                <ClientContractDocumentPreview engagement={engagement} />
              ) : null}
              {!inReview && engagement.status !== "GENERATING" && !engagement.bodyMarkdown.trim() ? (
                <p className="text-sm text-muted">No document yet.</p>
              ) : null}
            </div>
          ) : null}

          {main === "payments" ? (
            <div className="mt-4">
              {paymentLinks.length === 0 ? (
                <p className="text-sm text-muted">No payment links on this agreement.</p>
              ) : (
                <ul className="divide-y divide-[var(--admin-border)] rounded-lg border border-[var(--admin-border)]">
                  {paymentLinks.map((link) => (
                    <li key={link.id}>
                      <Link
                        href={`/admin/payment-links/${link.id}`}
                        className="flex items-center justify-between gap-3 px-3 py-3 text-sm hover:bg-[var(--admin-surface-hover)]"
                      >
                        <span>
                          <span className="font-medium">{link.invoiceNumber}</span>
                          <span className="mt-0.5 block text-xs text-muted">{link.status}</span>
                        </span>
                        <span>{formatMoney(link.amountLocal, link.currency)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {main === "delivery" ? (
            <div className="mt-4">
              <ContractEngagementOpsPanel engagement={engagement} paymentLinks={paymentLinks} />
              {engagement.status === "GENERATING" ||
              engagement.status === "PENDING_REVIEW" ||
              engagement.status === "GENERATION_FAILED" ? (
                <p className="text-sm text-muted">Delivery tracking starts after the agreement is sent.</p>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function moneyLine(links: PaymentLink[]): string {
  const byCurrency = new Map<string, number>();
  for (const link of links) {
    byCurrency.set(link.currency, (byCurrency.get(link.currency) ?? 0) + link.amountLocal);
  }
  return [...byCurrency.entries()].map(([currency, amount]) => formatMoney(amount, currency)).join(" · ");
}

function moneyTotal(links: PaymentLink[], currency: string): string {
  if (links.length === 0) return formatMoney(0, currency);
  return moneyLine(links);
}

function milestoneLabel(status: string): string {
  if (status === "in_progress") return "In progress";
  if (status === "done") return "Done";
  return "Pending";
}

function PaymentPill({ status }: { status: PaymentLink["status"] }) {
  const tone =
    status === "PAID"
      ? "bg-emerald-500/15 text-emerald-300"
      : status === "FAILED" || status === "CANCELLED" || status === "EXPIRED"
        ? "bg-red-500/15 text-red-300"
        : status === "SENT" || status === "PENDING"
          ? "bg-sky-500/15 text-sky-300"
          : "bg-white/10 text-muted";
  const label = status === "PAID" ? "Paid" : status.charAt(0) + status.slice(1).toLowerCase();
  return <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${tone}`}>{label}</span>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--admin-border)] py-2 text-sm last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

function SideTab({
  current,
  id,
  onSelect,
  children,
}: {
  current: "details" | "terms";
  id: "details" | "terms";
  onSelect: (id: "details" | "terms") => void;
  children: ReactNode;
}) {
  const selected = current === id;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={`rounded-t-lg px-2 py-1.5 text-sm ${selected ? "border-b-2 border-foreground text-foreground" : "text-muted"}`}
      onClick={() => onSelect(id)}
    >
      {children}
    </button>
  );
}

function MainTab({
  current,
  id,
  onSelect,
  children,
}: {
  current: "overview" | "document" | "payments" | "delivery";
  id: "overview" | "document" | "payments" | "delivery";
  onSelect: (id: "overview" | "document" | "payments" | "delivery") => void;
  children: ReactNode;
}) {
  const selected = current === id;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={`rounded-t-lg px-2.5 py-2 text-sm ${selected ? "border-b-2 border-foreground text-foreground" : "text-muted hover:text-foreground"}`}
      onClick={() => onSelect(id)}
    >
      {children}
    </button>
  );
}

function Metric({
  label,
  value,
  pill,
  caption,
}: {
  label: string;
  value: string;
  pill?: ReactNode;
  caption?: string;
}) {
  return (
    <div className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <p className="text-3xl font-medium tracking-tight text-foreground">{value}</p>
        {typeof pill === "string" ? (
          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-muted">{pill}</span>
        ) : (
          pill
        )}
      </div>
      {caption ? <p className="mt-2 text-xs leading-relaxed text-muted">{caption}</p> : null}
    </div>
  );
}
