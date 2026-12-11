"use client";

import { RepoScanDrawer } from "@/components/stackwise/RepoScanDrawer";
import { useToast } from "@/components/ToastProvider";

export function RepoScanDrawerDemo() {
  const toast = useToast();

  return (
    <RepoScanDrawer
      className="mx-auto max-w-lg shadow-none"
      onOpenGitHub={() => toast.toast("Open on GitHub — demo only")}
      onSettings={() => toast.toast("Settings — demo only")}
      onScanNow={() => toast.toast("Scan started — demo only")}
    />
  );
}