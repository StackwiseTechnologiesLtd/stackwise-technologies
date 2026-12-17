"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ContractEngagementOpsPanel } from "@/components/admin/ContractEngagementOpsPanel";
import { ContractReviewPanel } from "@/components/admin/ContractReviewPanel";
import { ContractStatusBadge } from "@/components/admin/ContractStatusBadge";
import { ClientContractDocumentPreview } from "@/components/contracts/ClientContractDocumentPreview";
import {
  contractDeliveryPhaseLabel,
  contractDocumentKindLabel,
  contractStatusLabel,
  isContractPortalPublic,
  type ContractEngagement,
  type ContractFileKind,
} from "@/lib/contracts/types";
import { formatDate } from "@/lib/format-datetime";
import { formatMoney } from "@/lib/currency";
import type { PaymentLink } from "@/lib/payments/types";

type Neighbor = { id: string; reference: string } | null;
type MainTabId = "overview" | "activity" | "lines" | "payments" | "signers" | "document" | "delivery";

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
  const [main, setMain] = useState<MainTabId>("overview");
  const [briefOpen, setBriefOpen] = useState(false);
  const [favorite, setFavorite] = useState(() => {
    try {
      const raw = sessionStorage.getItem(FAVORITES_KEY);
      const ids = raw ? (JSON.parse(raw) as string[]) : [];
      return ids.includes(engagement.id);
    } catch {
      return false;
    }
  });
  const [openDoc, setOpenDoc] = useState<string | null>(null);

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
  const scopeLines = paymentLinks.flatMap((link) =>
    link.lineItems.map((item, index) => {
      const quantity = Number(item.quantity) || 0;
      const unit = Number(item.unitPriceUsd) || 0;
      return {
        key: `${link.id}-${index}`,
        name: item.name,
        quantity,
        unit,
        amount: quantity * unit,
        currency: link.currency,
      };
    }),
  );
  const activity = buildActivity(engagement, paymentLinks);
  const documentCards = agreementDocuments(engagement);
  const paidAmount = sumAmount(paid, currency);
  const openAmount = sumAmount(open, currency);
  const barTotal = paidAmount + openAmount;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <Link
          href="/admin/contracts"
          aria-label="Close agreement"
          className="grid size-10 touch-manipulation place-items-center rounded-lg text-muted hover:bg-[var(--admin-surface-hover)] hover:text-foreground sm:size-8"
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
            <dl className="mt-2">
              <RailRow label="Customer">
                <Chip>{engagement.customerName}</Chip>
              </RailRow>
              <RailRow label="Company">
                <Chip>{engagement.companyName || "—"}</Chip>
              </RailRow>
              <RailRow label="Email">
                <Chip>{engagement.customerEmail}</Chip>
              </RailRow>
              <RailRow label="Status">
                <ContractStatusBadge status={engagement.status} />
              </RailRow>
              <RailRow label="Type">
                <Chip>{contractDocumentKindLabel(engagement.documentKind)}</Chip>
              </RailRow>
              <RailRow label="Phase">
                <Chip>{contractDeliveryPhaseLabel(engagement.deliveryPhase)}</Chip>
              </RailRow>
              <RailRow label="Sent">
                <Chip>{engagement.sentAt ? formatDate(engagement.sentAt) : "Not sent"}</Chip>
              </RailRow>
              <RailRow label="Accepted">
                <Chip>
                  {engagement.acceptedAt
                    ? `${formatDate(engagement.acceptedAt)}${engagement.acceptedByName ? ` · ${engagement.acceptedByName}` : ""}`
                    : "Not accepted"}
                </Chip>
              </RailRow>
            </dl>
          ) : (
            <dl className="mt-2">
              <RailRow label="Type">
                <Chip>{contractDocumentKindLabel(engagement.documentKind)}</Chip>
              </RailRow>
              <RailRow label="Sent">
                <Chip>{engagement.sentAt ? formatDate(engagement.sentAt) : "Not sent"}</Chip>
              </RailRow>
              <RailRow label="Accepted">
                <Chip>{engagement.acceptedAt ? formatDate(engagement.acceptedAt) : "Not accepted"}</Chip>
              </RailRow>
              <div className="mt-3">
                <p className="text-xs text-muted">Commercial notes</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                  {engagement.commercialNotes || "No commercial notes on this agreement."}
                </p>
              </div>
              {engagement.servicesBrief ? (
                <div className="mt-3">
                  <p className="text-xs text-muted">Brief</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted">{engagement.servicesBrief}</p>
                </div>
              ) : null}
            </dl>
          )}
        </aside>

        <section className="min-w-0">
          <div
            className="-mx-0.5 flex gap-0.5 overflow-x-auto border-b border-[var(--admin-border)] pb-px scrollbar-none"
            role="tablist"
            aria-label="Agreement sections"
          >
            <MainTab current={main} id="overview" onSelect={setMain}>
              Overview
            </MainTab>
            <MainTab current={main} id="activity" onSelect={setMain}>
              Activity
            </MainTab>
            <MainTab current={main} id="lines" onSelect={setMain}>
              Line items
            </MainTab>
            <MainTab current={main} id="payments" onSelect={setMain}>
              Payments {paymentLinks.length}
            </MainTab>
            <MainTab current={main} id="signers" onSelect={setMain}>
              Signers
            </MainTab>
            <MainTab current={main} id="document" onSelect={setMain}>
              Documents {documentCards.length}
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
              <div className="mt-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <p>Payments by status</p>
                  <p className="font-medium">{moneyTotal([...paid, ...open], currency)}</p>
                </div>
                <div className="mt-3 flex h-1.5 overflow-hidden rounded-md bg-white/10">
                  {barTotal > 0 ? (
                    <div className="h-full bg-emerald-400" style={{ width: `${(paidAmount / barTotal) * 100}%` }} />
                  ) : null}
                  {barTotal > 0 ? (
                    <div className="h-full bg-sky-400" style={{ width: `${(openAmount / barTotal) * 100}%` }} />
                  ) : null}
                </div>
                <p className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
                  <span>Paid {moneyTotal(paid, currency)}</span>
                  <span>Open {moneyTotal(open, currency)}</span>
                </p>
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
                    <h3 className="text-sm font-medium">Line items</h3>
                    <button type="button" className="text-xs text-muted hover:text-foreground" onClick={() => setMain("lines")}>
                      View all
                    </button>
                  </div>
                  {scopeLines.length === 0 ? (
                    <p className="mt-4 text-sm text-muted">No line items on the payment links.</p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {scopeLines.slice(0, 4).map((line) => (
                        <li key={line.key} className="flex items-start justify-between gap-3 text-sm">
                          <span>
                            <span className="block">{line.name}</span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {line.quantity} × {formatMoney(line.unit, line.currency)}
                            </span>
                          </span>
                          <span>{formatMoney(line.amount, line.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {main === "activity" ? <ActivityList events={activity} /> : null}

          {main === "lines" ? (
            <div className="mt-4">
              <p className="text-sm text-muted">
                {scopeLines.length === 1 ? "1 line item" : `${scopeLines.length} line items`}
              </p>
              {scopeLines.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Line items appear when a payment link is added.</p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--admin-border)]">
                  <table className="w-full min-w-[32rem] text-left text-sm">
                    <thead className="text-xs text-muted">
                      <tr className="border-b border-[var(--admin-border)]">
                        <th className="px-3 py-2 font-medium">Description</th>
                        <th className="px-3 py-2 text-right font-medium">Qty</th>
                        <th className="px-3 py-2 text-right font-medium">Unit price</th>
                        <th className="px-3 py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scopeLines.map((line) => (
                        <tr key={line.key} className="border-b border-[var(--admin-border)] last:border-0">
                          <td className="px-3 py-3">{line.name}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{line.quantity}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{formatMoney(line.unit, line.currency)}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{formatMoney(line.amount, line.currency)}</td>
                        </tr>
                      ))}
                      <tr>
                        <td className="px-3 py-3 font-medium" colSpan={3}>
                          Total
                        </td>
                        <td className="px-3 py-3 text-right font-medium tabular-nums">
                          {formatMoney(
                            scopeLines.reduce((sum, line) => sum + line.amount, 0),
                            currency,
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {main === "signers" ? (
            <div className="mt-4">
              <h2 className="text-sm font-medium">Signers</h2>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-muted">For {engagement.companyName || engagement.customerName}</p>
                    {engagement.acceptedAt ? (
                      <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Signed {formatDate(engagement.acceptedAt)}
                      </span>
                    ) : (
                      <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-muted">Not signed</span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-medium">{engagement.acceptedByName || engagement.customerName}</p>
                  <p className="mt-1 text-xs text-muted">{engagement.customerEmail}</p>
                </article>
                <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-muted">For Stackwise</p>
                    {engagement.sentAt ? (
                      <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Sent {formatDate(engagement.sentAt)}
                      </span>
                    ) : (
                      <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-muted">Not sent</span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-medium">Stackwise Technologies</p>
                  <p className="mt-1 text-xs text-muted">Sends the agreement. The client signs on the portal.</p>
                </article>
              </div>
            </div>
          ) : null}

          {main === "document" ? (
            <div className="mt-4">
              <p className="text-sm text-muted">
                {documentCards.length === 1 ? "1 document" : `${documentCards.length} documents`}
              </p>
              {documentCards.length === 0 ? (
                <p className="mt-3 text-sm text-muted">No documents on this agreement yet.</p>
              ) : (
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {documentCards.map((doc) => {
                    const selected = openDoc === doc.id;
                    return (
                      <li key={doc.id}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setOpenDoc(selected ? null : doc.id)}
                          className={`flex w-full items-start gap-3 rounded-lg border bg-[var(--admin-surface)] p-4 text-left hover:bg-[var(--admin-surface-hover)] ${
                            selected ? "border-[var(--accent)]" : "border-[var(--admin-border)]"
                          }`}
                        >
                          <FileGlyph kind={doc.kind} />
                          <span className="min-w-0">
                            <span className="block truncate text-sm">{doc.name}</span>
                            <span className="mt-1 block text-xs text-muted">
                              {doc.detail} · {formatDate(doc.createdAt)}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {openDoc === "agreement" ? (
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
              {openDoc && openDoc !== "agreement" ? (
                <article className="mt-4 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
                  <h2 className="text-sm font-medium">
                    {documentCards.find((doc) => doc.id === openDoc)?.name}
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">
                    {documentCards.find((doc) => doc.id === openDoc)?.note || "No notes on this file."}
                  </p>
                </article>
              ) : null}
            </div>
          ) : null}

          {main === "payments" ? (
            <div className="mt-4">
              <p className="text-sm text-muted">
                {paymentLinks.length === 1 ? "1 payment" : `${paymentLinks.length} payments`}
              </p>
              {paymentLinks.length === 0 ? (
                <p className="mt-3 text-sm text-muted">No payment links on this agreement.</p>
              ) : (
                <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--admin-border)]">
                  <table className="w-full min-w-[36rem] text-left text-sm">
                    <thead className="text-xs text-muted">
                      <tr className="border-b border-[var(--admin-border)]">
                        <th className="px-3 py-2 font-medium">Invoice</th>
                        <th className="px-3 py-2 font-medium">Issued</th>
                        <th className="px-3 py-2 font-medium">Paid</th>
                        <th className="px-3 py-2 text-right font-medium">Amount</th>
                        <th className="px-3 py-2 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentLinks.map((link) => (
                        <tr key={link.id} className="border-b border-[var(--admin-border)] last:border-0">
                          <td className="px-3 py-3">
                            <Link href={`/admin/payment-links/${link.id}`} className="text-accent hover:underline">
                              {link.invoiceNumber}
                            </Link>
                          </td>
                          <td className="px-3 py-3 text-muted">{formatDate(link.sentAt ?? link.createdAt)}</td>
                          <td className="px-3 py-3 text-muted">{link.paidAt ? formatDate(link.paidAt) : "—"}</td>
                          <td className="px-3 py-3 text-right tabular-nums">{formatMoney(link.amountLocal, link.currency)}</td>
                          <td className="px-3 py-3 text-right">
                            <PaymentPill status={link.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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

function agreementDocuments(engagement: ContractEngagement): {
  id: string;
  name: string;
  kind: ContractFileKind | "agreement";
  detail: string;
  createdAt: number;
  note: string | null;
}[] {
  const cards: {
    id: string;
    name: string;
    kind: ContractFileKind | "agreement";
    detail: string;
    createdAt: number;
    note: string | null;
  }[] = [];
  if (engagement.bodyMarkdown.trim() || engagement.status === "GENERATING" || engagement.status === "PENDING_REVIEW") {
    const words = engagement.bodyMarkdown.trim() ? engagement.bodyMarkdown.trim().split(/\s+/).length : 0;
    const pages = Math.max(1, Math.ceil(words / 350));
    cards.push({
      id: "agreement",
      name: `${engagement.reference} ${contractDocumentKindLabel(engagement.documentKind)}.md`,
      kind: "agreement",
      detail: pages === 1 ? "1 page" : `${pages} pages`,
      createdAt: engagement.updatedAt,
      note: null,
    });
  }
  for (const file of engagement.documents) {
    cards.push(file);
  }
  return cards;
}

function FileGlyph({ kind }: { kind: ContractFileKind | "agreement" }) {
  const tone =
    kind === "sheet" || kind === "csv"
      ? "bg-emerald-500/20 text-emerald-300"
      : kind === "slides"
        ? "bg-orange-500/20 text-orange-300"
        : kind === "text"
          ? "bg-sky-500/20 text-sky-300"
          : "bg-red-500/20 text-red-300";
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-md ${tone}`} aria-hidden>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
        <path d="M14 3v6h6" />
      </svg>
    </span>
  );
}

function sumAmount(links: PaymentLink[], currency: string): number {
  return links.filter((link) => link.currency === currency).reduce((sum, link) => sum + link.amountLocal, 0);
}

function buildActivity(engagement: ContractEngagement, links: PaymentLink[]): { at: number; text: string }[] {
  const events: { at: number; text: string }[] = [
    { at: engagement.createdAt, text: "Agreement drafted" },
  ];
  if (engagement.sentAt) events.push({ at: engagement.sentAt, text: `Sent to ${engagement.customerName}` });
  if (engagement.acceptedAt) {
    events.push({
      at: engagement.acceptedAt,
      text: `${engagement.acceptedByName || engagement.customerName} accepted`,
    });
  }
  if (engagement.clientFeedbackAt) events.push({ at: engagement.clientFeedbackAt, text: "Client sent feedback" });
  for (const link of links) {
    const issued = link.sentAt ?? link.createdAt;
    events.push({ at: issued, text: `Invoice ${link.invoiceNumber} issued` });
    if (link.paidAt) events.push({ at: link.paidAt, text: `${engagement.companyName || engagement.customerName} paid ${link.invoiceNumber}` });
  }
  return events.sort((a, b) => b.at - a.at);
}

function ActivityList({ events }: { events: { at: number; text: string }[] }) {
  const groups = new Map<string, { at: number; text: string }[]>();
  for (const event of events) {
    const label = new Date(event.at).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
    const bucket = groups.get(label) ?? [];
    bucket.push(event);
    groups.set(label, bucket);
  }
  if (events.length === 0) return <p className="mt-4 text-sm text-muted">No activity yet.</p>;
  return (
    <div className="mt-4 space-y-6">
      <h2 className="text-sm font-medium">Activity</h2>
      {[...groups.entries()].map(([label, items]) => (
        <section key={label}>
          <h3 className="text-sm text-muted">{label}</h3>
          <ul className="mt-2 space-y-2">
            {items.map((item) => (
              <li key={`${item.at}-${item.text}`} className="flex items-start justify-between gap-3 text-sm">
                <span>{item.text}</span>
                <span className="shrink-0 text-xs text-muted">{formatDate(item.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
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

function RailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="inline-flex max-w-[12rem] truncate rounded-md bg-white/10 px-2 py-0.5 text-xs">{children}</span>;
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
  current: MainTabId;
  id: MainTabId;
  onSelect: (id: MainTabId) => void;
  children: ReactNode;
}) {
  const selected = current === id;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={`shrink-0 touch-manipulation rounded-t-lg px-2.5 py-2.5 text-sm sm:py-2 ${selected ? "border-b-2 border-foreground text-foreground" : "text-muted hover:text-foreground"}`}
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
