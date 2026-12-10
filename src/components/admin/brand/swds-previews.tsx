"use client";

import { CapsuleBars } from "@/components/swds/capsule-bars";
import { DeltaChip } from "@/components/swds/delta-chip";
import { EventVolumeCard } from "@/components/swds/event-volume-card";
import { KpiCard } from "@/components/swds/kpi-card";
import { LineHighlight } from "@/components/swds/line-highlight";
import type { ReactNode } from "react";

export function SwdsPreviewShell({
  children,
  wide,
  gallery,
}: {
  children: ReactNode;
  wide?: boolean;
  gallery?: boolean;
}) {
  if (gallery) {
    return (
      <div
        data-system="loopo"
        className={`flex size-full items-center justify-center overflow-auto bg-fu-page ${wide ? "" : ""}`}
      >
        <div className={wide ? "w-full min-w-[min(100%,520px)]" : "w-full"}>{children}</div>
      </div>
    );
  }
  return (
    <div
      data-system="loopo"
      className={`overflow-auto rounded-fu-md bg-fu-page p-3 ${wide ? "min-w-[min(100%,520px)]" : "w-full"}`}
    >
      {children}
    </div>
  );
}

export function SwdsComponentPreview({ slug, gallery = false }: { slug: string; gallery?: boolean }) {
  const shell = (children: ReactNode, wide?: boolean) => (
    <SwdsPreviewShell gallery={gallery} wide={wide}>
      {children}
    </SwdsPreviewShell>
  );

  const nodes: Record<string, ReactNode> = {
    "delta-chip": shell(
      <div className="flex flex-wrap gap-2">
        <DeltaChip value={12.4} />
        <DeltaChip value={-3.2} />
      </div>,
    ),
    "kpi-card": shell(<KpiCard label="MRR" value="$84.2k" delta={6.8} />),
    "capsule-bars": shell(<CapsuleBars />, true),
    "line-highlight": shell(<LineHighlight />, true),
    "event-volume-card": shell(
      <div className="flex w-full justify-center [&>div]:max-w-none [&>div]:scale-[0.88] [&>div]:origin-center">
        <EventVolumeCard />
      </div>,
      true,
    ),
  };

  const node = nodes[slug];
  if (!node) {
    return shell(<p className="text-xs text-fu-muted">Preview not wired for {slug}.</p>);
  }
  return node;
}