"use client";

import { LiveEvalDrawer } from "@/components/stackwise/LiveEvalDrawer";
import { useToast } from "@/components/ToastProvider";

export function LiveEvalDrawerDemo() {
  const toast = useToast();

  return (
    <LiveEvalDrawer
      className="mx-auto max-w-2xl shadow-none"
      onPause={() => toast.toast("Paused — demo only")}
      onPlay={() => toast.toast("Resume — demo only")}
      onStop={() => toast.toast("Stop — demo only")}
      onOpenFullRun={() => toast.toast("Open full run — demo only")}
    />
  );
}