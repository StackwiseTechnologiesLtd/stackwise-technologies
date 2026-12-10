"use client";

import { CapsuleBars } from "@/components/swds/capsule-bars";
import { DeltaChip } from "@/components/swds/delta-chip";
import { EventVolumeCard } from "@/components/swds/event-volume-card";
import { KpiCard } from "@/components/swds/kpi-card";
import { LineHighlight } from "@/components/swds/line-highlight";
import type { ReactNode } from "react";

export function SwdsPreviewShell({
  children,
  gallery,
}: {
  children: ReactNode;
  gallery?: boolean;
}) {
  return (
    <div
      data-system="loopo"
      className={
        gallery
          ? "flex size-full items-center justify-center overflow-hidden bg-fu-page px-2 py-1"
          : "overflow-auto rounded-fu-md bg-fu-page p-3"
      }
    >
      <div className={gallery ? "w-full max-w-full" : "w-full"}>{children}</div>
    </div>
  );
}

export function SwdsComponentPreview({ slug, gallery = false }: { slug: string; gallery?: boolean }) {
  const shell = (children: ReactNode) => <SwdsPreviewShell gallery={gallery}>{children}</SwdsPreviewShell>;

  const compact = gallery;

  const nodes: Record<string, ReactNode> = {
    "delta-chip": shell(
      <div className="flex flex-wrap items-center justify-center gap-2">
        <DeltaChip value={12.4} />
        <DeltaChip value={-3.2} />
      </div>,
    ),
    "kpi-card": shell(<KpiCard label="MRR" value="$84.2k" delta={6.8} compact={compact} />),
    "capsule-bars": shell(<CapsuleBars compact={compact} />),
    "line-highlight": shell(<LineHighlight compact={compact} />),
    "event-volume-card": shell(<EventVolumeCard compact={compact} />),
  };

  const node = nodes[slug];
  if (!node) {
    return shell(<p className="text-center text-xs text-fu-muted">Preview not wired for {slug}.</p>);
  }
  return node;
}