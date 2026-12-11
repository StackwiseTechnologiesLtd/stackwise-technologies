"use client";

import { LiveConsoleDrawer } from "@/components/stackwise/LiveConsoleDrawer";
import { useToast } from "@/components/ToastProvider";

export function LiveConsoleDrawerDemo() {
  const toast = useToast();

  return (
    <LiveConsoleDrawer
      className="mx-auto max-w-2xl shadow-none"
      onDownloadLog={() => toast.toast("Download log — demo only")}
      onPause={() => toast.toast("Paused — demo only")}
      onStop={() => toast.toast("Stop run — demo only")}
    />
  );
}