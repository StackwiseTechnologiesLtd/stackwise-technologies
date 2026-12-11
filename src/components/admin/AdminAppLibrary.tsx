"use client";

import { IntegrationsWorkspace } from "@/components/admin/IntegrationsWorkspace";
import Link from "next/link";
import type { ReactNode } from "react";

/** @deprecated Prefer `/admin/integrations`. Kept for deep links from older home flows. */
export function AdminAppLibrary({ onBack }: { onBack: () => void }) {
  return (
    <div className="px-4 py-6 text-[#fafafa] sm:px-6">
      <motion-safe-bar>
        <button type="button" className="text-sm text-[#8a8a8a] hover:text-white" onClick={onBack}>
          ← Home
        </button>
        <Link href="/admin/integrations" className="text-sm text-[#8a8a8a] hover:text-white">
          Open full page
        </Link>
      </motion-safe-bar>
      <div className="[&_h1]:text-white [&_p]:text-[#a3a3a3]">
        <IntegrationsWorkspace />
      </div>
    </div>
  );
}

function motion-safe-bar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-3">{children}</div>;
}