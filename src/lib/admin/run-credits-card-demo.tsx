"use client";

import { RunCreditsCard } from "@/components/stackwise/RunCreditsCard";
import { runCreditsDemoProps } from "@/lib/admin/run-credits-card-demo-data";
import { useToast } from "@/components/ToastProvider";

export function RunCreditsCardDemo() {
  const toast = useToast();
  const props = runCreditsDemoProps();

  return (
    <RunCreditsCard
      {...props}
      onBuyCredits={() => toast.toast("Buy credits — demo only")}
      onAutoTopUp={() => toast.toast("Auto top-up settings — demo only")}
      className="w-full max-w-xl"
    />
  );
}