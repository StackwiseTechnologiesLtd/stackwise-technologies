"use client";

import { TranscriptDiffDrawer } from "@/components/stackwise/TranscriptDiffDrawer";
import { useToast } from "@/components/ToastProvider";

export function TranscriptDiffDrawerDemo() {
  const toast = useToast();

  return (
    <TranscriptDiffDrawer
      className="mx-auto max-w-4xl shadow-none"
      onOpenTrace={() => toast.toast("Open trace — demo only")}
      onCreateGateRule={() => toast.toast("Create gate rule — demo only")}
      onMarkResolved={() => toast.toast("Marked resolved — demo only")}
    />
  );
}