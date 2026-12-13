"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import type { PaymentLink } from "@/lib/payments/types";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";

export function SendLinkButton({
  id,
  status,
  className = ADMIN_BTN_SECONDARY,
}: {
  id: string;
  status?: PaymentLink["status"];
  className?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  async function send() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/payment-links/${id}/send`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to send");
      const resent = status != null && status !== "DRAFT";
      toast.success(resent ? "Invoice email resent to customer." : "Payment link emailed to customer.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={send}
      disabled={loading}
      className={className}
    >
      {loading
        ? "Sending…"
        : status === "SENT" || status === "PENDING" || status === "FAILED"
          ? "Resend invoice email"
          : "Email payment link"}
    </button>
  );
}
