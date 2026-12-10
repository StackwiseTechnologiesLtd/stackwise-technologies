"use client";

import { CapsuleBars } from "@/components/swds/capsule-bars";
import { DeltaChip } from "@/components/swds/delta-chip";
import { EventVolumeCard } from "@/components/swds/event-volume-card";
import { KpiCard } from "@/components/swds/kpi-card";
import { LineHighlight } from "@/components/swds/line-highlight";
import type { ReactNode } from "react";

export function SwdsPreviewShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      data-system="loopo"
      className={`overflow-auto rounded-fu-md bg-fu-page p-3 ${wide ? "min-w-[min(100%,520px)]" : "w-full"}`}
    >
      {children}
    </div>
  );
}

const PREVIEW_NODES: Record<string, ReactNode> = {
  "delta-chip": (
    <SwdsPreviewShell>
      <div className="flex flex-wrap gap-2">
        <DeltaChip value={12.4} />
        <DeltaChip value={-3.2} />
      </div>
    </SwdsPreviewShell>
  ),
  "kpi-card": (
    <SwdsPreviewShell>
      <KpiCard label="MRR" value="$84.2k" delta={6.8} />
    </SwdsPreviewShell>
  ),
  "capsule-bars": (
    <SwdsPreviewShell wide>
      <CapsuleBars />
    </SwdsPreviewShell>
  ),
  "line-highlight": (
    <SwdsPreviewShell wide>
      <LineHighlight />
    </SwdsPreviewShell>
  ),
  "event-volume-card": (
    <SwdsPreviewShell wide>
      <EventVolumeCard />
    </SwdsPreviewShell>
  ),
};

export function SwdsComponentPreview({ slug }: { slug: string }) {
  const node = PREVIEW_NODES[slug];
  if (!node) {
    return (
      <SwdsPreviewShell>
        <p className="text-xs text-fu-muted">Preview not wired for {slug}.</p>
      </SwdsPreviewShell>
    );
  }
  return node;
}