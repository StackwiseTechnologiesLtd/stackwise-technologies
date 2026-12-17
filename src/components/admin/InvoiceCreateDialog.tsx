"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import { StackwiseSelect } from "@/components/stackwise";
import type { InvoiceAgreementRef } from "@/lib/admin/invoice-board";
import { formatMoney } from "@/lib/currency";
import {
  DEFAULT_PAYMENT_METHODS_OPTION,
  type PaymentMethodsOption,
} from "@/lib/payments/payment-methods";
import { selectableInvoiceCurrencies } from "@/lib/payments/invoice-currencies";
import type { CardProcessor } from "@/lib/payments/processor";
import type { LineItem, PaymentLink } from "@/lib/payments/types";
import { SERVICES_CATALOG } from "@/lib/services-catalog";
import { ADMIN_INPUT } from "@/lib/ui/admin";

type Customer = { name: string; email: string; company: string | null };
type StartMode = "draft" | "catalog" | "oneoff";

function usd(amount: number): string {
  return formatMoney(amount, "USD");
}

function parseAmount(text: string): number | null {
  const dollar = text.match(/\$\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/);
  const phrase = text.match(
    /\b(?:of|for|deposit|invoice|charge|fee)\s+\$?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
  );
  const raw = dollar?.[1] ?? phrase?.[1];
  if (!raw) return null;
  const amount = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

function parseEmail(text: string): string | null {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : null;
}

function isBillToComplete(name: string, email: string): boolean {
  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();
  return trimmedName.length > 0 && trimmedEmail.includes("@") && trimmedEmail.includes(".");
}

function customersFrom(
  agreements: Record<string, InvoiceAgreementRef>,
  links: PaymentLink[],
): Customer[] {
  const byEmail = new Map<string, Customer>();
  for (const agreement of Object.values(agreements)) {
    const email = agreement.customerEmail.trim().toLowerCase();
    if (!email || byEmail.has(email)) continue;
    byEmail.set(email, {
      name: agreement.customerName,
      email,
      company: agreement.companyName,
    });
  }
  for (const link of links) {
    const email = link.customerEmail.trim().toLowerCase();
    if (!email || byEmail.has(email)) continue;
    byEmail.set(email, { name: link.customerName, email, company: null });
  }
  return [...byEmail.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function InvoiceCreateDialog({
  agreements,
  links,
  cardProcessor,
  paystackCurrencies,
  onClose,
}: {
  agreements: Record<string, InvoiceAgreementRef>;
  links: PaymentLink[];
  cardProcessor: CardProcessor;
  paystackCurrencies: string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const recentCustomers = useMemo(() => customersFrom(agreements, links), [agreements, links]);
  const example = recentCustomers[0]
    ? `${recentCustomers[0].company || recentCustomers[0].name}: website rebuild deposit of 4800`
    : "Website rebuild deposit of 4800";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [brief, setBrief] = useState("");
  const [filled, setFilled] = useState(false);
  const [billName, setBillName] = useState("");
  const [billEmail, setBillEmail] = useState("");
  const [agreementId, setAgreementId] = useState("");
  const [startMode, setStartMode] = useState<StartMode>("draft");
  const [serviceId, setServiceId] = useState(SERVICES_CATALOG[0]?.id ?? "");
  const [oneOffName, setOneOffName] = useState("One-off charge");
  const [oneOffAmount, setOneOffAmount] = useState("");
  const [currency, setCurrency] = useState("KES");
  const [saving, setSaving] = useState(false);

  const amount = parseAmount(brief);
  const matchedCustomer = recentCustomers.find((customer) => {
    const hay = brief.toLowerCase();
    return (
      hay.includes(customer.name.toLowerCase()) ||
      (customer.company ? hay.includes(customer.company.toLowerCase()) : false)
    );
  });
  const matchedService = SERVICES_CATALOG.find((service) =>
    brief.toLowerCase().includes(service.name.toLowerCase()),
  );
  const customer = isBillToComplete(billName, billEmail)
    ? {
        name: billName.trim(),
        email: billEmail.trim().toLowerCase(),
        company: null as string | null,
      }
    : null;

  const customerAgreements = Object.entries(agreements).filter(([, agreement]) =>
    customer ? agreement.customerEmail.trim().toLowerCase() === customer.email : false,
  );
  const selectedAgreement = agreementId ? agreements[agreementId] : null;

  const currencies = selectableInvoiceCurrencies(
    DEFAULT_PAYMENT_METHODS_OPTION,
    cardProcessor,
    paystackCurrencies,
  );
  const currencyCode = currencies.some((item) => item.code === currency)
    ? currency
    : currencies[0]?.code ?? "KES";

  const draftLine: LineItem | null = matchedService
    ? {
        serviceId: matchedService.id,
        name: matchedService.name,
        description: matchedService.description,
        quantity: 1,
        unitPriceUsd: amount ?? matchedService.defaultPriceUsd,
      }
    : amount
      ? {
          serviceId: "custom",
          name: brief.trim().slice(0, 80) || "Services",
          description: brief.trim(),
          quantity: 1,
          unitPriceUsd: amount,
        }
      : null;

  const catalogService = SERVICES_CATALOG.find((service) => service.id === serviceId) ?? SERVICES_CATALOG[0];
  const oneOffValue = Number(oneOffAmount);
  const lineItems: LineItem[] =
    startMode === "catalog" && catalogService
      ? [
          {
            serviceId: catalogService.id,
            name: catalogService.name,
            description: catalogService.description,
            quantity: 1,
            unitPriceUsd: catalogService.defaultPriceUsd,
          },
        ]
      : startMode === "oneoff" && oneOffName.trim() && oneOffValue > 0
        ? [
            {
              serviceId: "custom",
              name: oneOffName.trim(),
              description: brief.trim() || undefined,
              quantity: 1,
              unitPriceUsd: oneOffValue,
            },
          ]
        : startMode === "draft" && draftLine
          ? [draftLine]
          : [];

  const total = lineItems.reduce((sum, item) => sum + item.quantity * item.unitPriceUsd, 0);
  const canContinue =
    step === 1
      ? isBillToComplete(billName, billEmail)
      : step === 2
        ? true
        : lineItems.length > 0 && total > 0;

  function applyRecentCustomer(item: Customer) {
    setBillName(item.name);
    setBillEmail(item.email);
    const first = Object.entries(agreements).find(
      ([, agreement]) => agreement.customerEmail.trim().toLowerCase() === item.email,
    );
    setAgreementId(first?.[0] ?? "");
  }

  function fillFromBrief() {
    setFilled(true);
    const emailFromBrief = parseEmail(brief);
    if (matchedCustomer) {
      setBillName(matchedCustomer.name);
      setBillEmail(matchedCustomer.email);
    } else if (emailFromBrief) {
      setBillEmail(emailFromBrief);
    }
    const agreement = Object.entries(agreements).find(([, item]) => {
      const hay = brief.toLowerCase();
      return hay.includes(item.reference.toLowerCase()) || hay.includes(item.title.toLowerCase());
    });
    if (agreement) setAgreementId(agreement[0]);
    else if (matchedCustomer) {
      const first = Object.entries(agreements).find(
        ([, item]) => item.customerEmail.trim().toLowerCase() === matchedCustomer.email,
      );
      if (first) setAgreementId(first[0]);
    }
    if (draftLine) setStartMode("draft");
  }

  async function writeInvoice() {
    if (!customer || lineItems.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/payment-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customer.name,
          customerEmail: customer.email,
          currency: currencyCode,
          lineItems,
          notes: brief.trim(),
          sendEmail: false,
          allowedPaymentMethods: DEFAULT_PAYMENT_METHODS_OPTION satisfies PaymentMethodsOption,
          contractEngagementId: agreementId || null,
        }),
      });
      const data = (await res.json()) as { link?: { id: string }; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not create the invoice");
      toast.success("Draft invoice created.");
      onClose();
      router.push(`/admin/payment-links/${data.link!.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the invoice");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-create-title"
        className="grid max-h-[min(96dvh,100%)] w-full max-w-4xl overflow-hidden rounded-t-2xl border border-[var(--admin-border)] bg-[var(--admin-canvas)] shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl lg:grid-cols-[280px_minmax(0,1fr)]"
        style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
      >
        <div className="hidden items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(120,80,160,0.35),_transparent_55%)] p-6 lg:flex">
          <article className="w-full rounded-xl border border-white/10 bg-black/40 p-4 text-sm">
            <p className="text-xs text-muted">Invoice</p>
            <p className="mt-3 text-xs text-muted">For</p>
            <p className="truncate">{brief.trim() || "…"}</p>
            <p className="mt-3 text-xs text-muted">Bill to</p>
            <p>{customer?.name || "—"}</p>
            <div className="mt-4 space-y-2">
              {lineItems.length === 0 ? (
                <>
                  <div className="h-2 w-3/4 rounded bg-white/10" />
                  <div className="h-2 w-1/2 rounded bg-white/10" />
                </>
              ) : (
                lineItems.map((item) => (
                  <p key={item.name} className="flex justify-between gap-2 text-xs">
                    <span className="truncate">{item.name}</span>
                    <span className="tabular-nums">{usd(item.unitPriceUsd * item.quantity)}</span>
                  </p>
                ))
              )}
            </div>
            <p className="mt-4 flex items-end justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-muted">Total</span>
              <span className="text-lg font-medium tabular-nums">{usd(total)}</span>
            </p>
          </article>
        </div>

        <div className="flex min-h-0 flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-foreground" style={{ width: `${(step / 3) * 100}%` }} />
            </div>
            <span className="text-xs text-muted">{step}/3</span>
            <button type="button" onClick={onClose} aria-label="Close" className="text-muted hover:text-foreground">
              ×
            </button>
          </div>

          {step === 1 ? (
            <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
              <h2 id="invoice-create-title" className="text-xl font-medium">
                Who is this invoice for?
              </h2>
              <p className="mt-1 text-sm text-muted">
                Bill to name and email — same as the full payment link form. No separate customer directory.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="text-muted">Customer name</span>
                  <input
                    value={billName}
                    onChange={(event) => setBillName(event.target.value)}
                    placeholder="Jane Client"
                    autoComplete="name"
                    className={`${ADMIN_INPUT} mt-1`}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-muted">Customer email</span>
                  <input
                    type="email"
                    value={billEmail}
                    onChange={(event) => setBillEmail(event.target.value)}
                    placeholder="client@company.com"
                    autoComplete="email"
                    className={`${ADMIN_INPUT} mt-1`}
                  />
                </label>
              </div>
              {recentCustomers.length > 0 ? (
                <div className="mt-3">
                  <p className="text-xs text-muted">From past invoices or agreements</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recentCustomers.slice(0, 8).map((item) => (
                      <button
                        key={item.email}
                        type="button"
                        onClick={() => applyRecentCustomer(item)}
                        className="max-w-full truncate rounded-md border border-[var(--admin-border)] px-2 py-1 text-xs text-foreground hover:border-[var(--accent)] hover:bg-white/5"
                      >
                        {item.company ? `${item.name} · ${item.company}` : item.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <h3 className="mt-6 text-sm font-medium">What&apos;s it for?</h3>
              <p className="mt-1 text-sm text-muted">
                Optional — describe the charge; Marc can suggest line items and amounts.
              </p>
              <textarea
                value={brief}
                onChange={(event) => {
                  setBrief(event.target.value);
                  setFilled(false);
                }}
                rows={4}
                placeholder={example}
                className="mt-3 w-full rounded-lg border border-[var(--admin-border)] bg-transparent px-3 py-2 text-sm outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                <button
                  type="button"
                  disabled={!brief.trim()}
                  onClick={fillFromBrief}
                  className="rounded-md border border-[var(--admin-border)] px-2 py-1 text-foreground disabled:opacity-40"
                >
                  Marc fills it in
                </button>
                <button type="button" className="hover:text-foreground" onClick={() => setBrief(example)}>
                  Use the example
                </button>
              </div>
              {filled ? (
                <ul className="mt-4 space-y-1 text-sm">
                  <li>
                    Bill to: {customer?.name || billName.trim() || "Add name and email above"}
                  </li>
                  <li>
                    Agreement:{" "}
                    {selectedAgreement
                      ? `${selectedAgreement.reference} · ${selectedAgreement.title}`
                      : "None matched"}
                  </li>
                  <li>
                    {draftLine
                      ? `Adds 1 line · ${usd(draftLine.unitPriceUsd)}`
                      : "No amount or catalog service in the description"}
                  </li>
                </ul>
              ) : null}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
              <h2 id="invoice-create-title" className="text-xl font-medium">
                Which agreement?
              </h2>
              <p className="mt-1 text-sm text-muted">
                Invoices can bill an agreement. The live one is picked when it matches.
              </p>
              <div className="mt-4 space-y-2">
                <AgreementChoice
                  selected={agreementId === ""}
                  title="No agreement"
                  meta="The invoice is not tied to an agreement."
                  onSelect={() => setAgreementId("")}
                />
                {customerAgreements.map(([id, agreement]) => (
                  <AgreementChoice
                    key={id}
                    selected={agreementId === id}
                    title={`${agreement.reference} · ${agreement.title}`}
                    meta={agreement.statusLabel}
                    onSelect={() => setAgreementId(id)}
                  />
                ))}
                {customerAgreements.length === 0 ? (
                  <p className="text-sm text-muted">No agreement on file for this customer.</p>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
              <h2 id="invoice-create-title" className="text-xl font-medium">
                How should it start?
              </h2>
              <p className="mt-1 text-sm text-muted">It opens as a draft. Nothing is emailed.</p>
              <div className="mt-4 space-y-2">
                <AgreementChoice
                  selected={startMode === "draft"}
                  title="Marc's draft"
                  meta={
                    draftLine
                      ? `${draftLine.name} · ${usd(draftLine.unitPriceUsd)}`
                      : "Add an amount or a catalog service name in the description."
                  }
                  onSelect={() => setStartMode("draft")}
                />
                <AgreementChoice
                  selected={startMode === "catalog"}
                  title="Catalog service"
                  meta="One line from the service list, at its usual price."
                  onSelect={() => setStartMode("catalog")}
                />
                {startMode === "catalog" && catalogService ? (
                  <StackwiseSelect
                    aria-label="Service"
                    value={catalogService.id}
                    onChange={setServiceId}
                    options={SERVICES_CATALOG.map((service) => ({
                      value: service.id,
                      label: `${service.name} — ${usd(service.defaultPriceUsd)}`,
                    }))}
                  />
                ) : null}
                <AgreementChoice
                  selected={startMode === "oneoff"}
                  title="One-off charge"
                  meta="A single fee you name and price."
                  onSelect={() => setStartMode("oneoff")}
                />
                {startMode === "oneoff" ? (
                  <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
                    <input
                      value={oneOffName}
                      onChange={(event) => setOneOffName(event.target.value)}
                      className="h-9 rounded-lg border border-[var(--admin-border)] bg-transparent px-3 text-sm"
                    />
                    <input
                      value={oneOffAmount}
                      onChange={(event) => setOneOffAmount(event.target.value)}
                      inputMode="decimal"
                      placeholder="USD"
                      className="h-9 rounded-lg border border-[var(--admin-border)] bg-transparent px-3 text-sm"
                    />
                  </div>
                ) : null}
              </div>
              <label className="mt-4 block text-sm">
                <span className="text-muted">Currency</span>
                <div className="mt-1">
                  <StackwiseSelect
                    aria-label="Currency"
                    value={currencyCode}
                    onChange={setCurrency}
                    options={currencies.map((item) => ({ value: item.code, label: item.label }))}
                  />
                </div>
              </label>
              {customer ? (
                <p className="mt-3 text-sm text-muted">
                  For {customer.name}
                  {selectedAgreement ? `, billing ${selectedAgreement.reference}` : ""}. Total {usd(total)}.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              {step > 1 ? (
                <button
                  type="button"
                  className="text-muted hover:text-foreground"
                  onClick={() => setStep((current) => (current === 1 ? 1 : ((current - 1) as 1 | 2 | 3)))}
                >
                  Back
                </button>
              ) : (
                <Link href="/admin/payment-links/new" className="text-muted hover:text-foreground">
                  Full form
                </Link>
              )}
            </div>
            {step < 3 ? (
              <button
                type="button"
                disabled={!canContinue}
                onClick={() => setStep((current) => (current === 3 ? 3 : ((current + 1) as 1 | 2 | 3)))}
                className="h-11 min-w-[9rem] touch-manipulation rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-40 sm:min-w-36 sm:h-10"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={!canContinue || saving}
                onClick={() => void writeInvoice()}
                className="h-11 min-w-[9rem] touch-manipulation rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-40 sm:min-w-36 sm:h-10"
              >
                {saving ? "Writing…" : "Write invoice"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AgreementChoice({
  selected,
  title,
  meta,
  onSelect,
}: {
  selected: boolean;
  title: string;
  meta: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`block w-full rounded-lg border px-3 py-2 text-left ${
        selected ? "border-[var(--accent)] bg-white/5" : "border-[var(--admin-border)]"
      }`}
    >
      <span className="block text-sm">{title}</span>
      <span className="mt-0.5 block text-xs text-muted">{meta}</span>
    </button>
  );
}
