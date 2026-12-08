"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import type { ContractEngagement } from "@/lib/contracts/types";
import { SERVICES_CATALOG } from "@/lib/services-catalog";
import { StackwiseSelect } from "@/components/stackwise";
import { SUPPORTED_CURRENCIES } from "@/lib/payments/types";
import { ADMIN_BTN_SECONDARY, ADMIN_INPUT } from "@/lib/ui/admin";

export function ContractDepositInvoiceForm({
  engagement,
}: {
  engagement: ContractEngagement;
}) {
  const router = useRouter();
  const toast = useToast();
  const [catalogId, setCatalogId] = useState(SERVICES_CATALOG[0]!.id);
  const catalogItem = useMemo(
    () => SERVICES_CATALOG.find((s) => s.id === catalogId) ?? SERVICES_CATALOG[0]!,
    [catalogId],
  );
  const [amountUsd, setAmountUsd] = useState(String(catalogItem.defaultPriceUsd));
  const [lineName, setLineName] = useState(`Deposit — ${engagement.reference}`);
  const [currency, setCurrency] = useState("KES");
  const [sendEmail, setSendEmail] = useState(true);
  const [loading, setLoading] = useState(false);

  function onCatalogChange(id: string) {
    setCatalogId(id);
    const item = SERVICES_CATALOG.find((s) => s.id === id);
    if (item) {
      setAmountUsd(String(item.defaultPriceUsd));
      if (lineName.startsWith("Deposit —")) {
        setLineName(`Deposit — ${engagement.reference}`);
      }
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const unitPriceUsd = Number.parseFloat(amountUsd);
    if (!Number.isFinite(unitPriceUsd) || unitPriceUsd <= 0) {
      toast.error("Enter a valid USD amount.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/contracts/${engagement.id}/payment-links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currency,
            sendEmail,
            lineItems: [
              {
                serviceId: catalogId,
                name: lineName.trim() || `Deposit — ${engagement.reference}`,
                quantity: 1,
                unitPriceUsd,
              },
            ],
          }),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to create invoice");
      toast.success(sendEmail ? "Invoice created and emailed." : "Invoice created.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-line bg-background p-4"
    >
      <p className="text-sm font-medium">Deposit invoice</p>
      <label className="block text-sm">
        <span className="text-muted">Catalog template</span>
        <div className="mt-1">
          <StackwiseSelect
            aria-label="Service template"
            value={catalogId}
            onChange={onCatalogChange}
            options={SERVICES_CATALOG.map((s) => ({
              value: s.id,
              label: s.name,
            }))}
          />
        </div>
      </label>
      <label className="block text-sm">
        <span className="text-muted">Line item label</span>
        <input
          value={lineName}
          onChange={(e) => setLineName(e.target.value)}
          className={`mt-1 ${ADMIN_INPUT}`}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="text-muted">Amount (USD)</span>
          <input
            type="number"
            min={1}
            step={0.01}
            value={amountUsd}
            onChange={(e) => setAmountUsd(e.target.value)}
            className={`mt-1 ${ADMIN_INPUT}`}
          />
        </label>
        <label className="block text-sm">
          <span className="text-muted">Charge currency</span>
          <div className="mt-1">
            <StackwiseSelect
              aria-label="Currency"
              value={currency}
              onChange={setCurrency}
              options={SUPPORTED_CURRENCIES.map((c) => ({
                value: c.code,
                label: c.label,
              }))}
            />
          </div>
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={sendEmail}
          onChange={(e) => setSendEmail(e.target.checked)}
        />
        Email payment link to client
      </label>
      <button type="submit" disabled={loading} className={ADMIN_BTN_SECONDARY}>
        {loading ? "Creating…" : "Create linked invoice"}
      </button>
    </form>
  );
}