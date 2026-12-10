"use client";

import type { ReactNode } from "react";
import { CopyReactButton } from "./CopyReactButton";

function systemLabel(system: string): string {
  if (system === "stackwise") return "Stackwise";
  return system.charAt(0).toUpperCase() + system.slice(1);
}

function tierLabel(tier: string): string {
  if (tier === "free") return "Free";
  if (tier === "pro") return "Pro";
  if (tier === "owned" || tier === "stackwise") return "Stackwise";
  return tier;
}

export function ComponentLibraryCard({
  title,
  system,
  tier,
  preview,
  copyCode,
  missing,
  missingMessage,
}: {
  title: string;
  system: string;
  tier: string;
  preview: ReactNode;
  copyCode?: string;
  missing?: boolean;
  missingMessage?: ReactNode;
}) {
  return (
    <article className="sw-gal-card group">
      <div className="sw-gal-card-tile">
        <div className="sw-gal-card-stage">
          <div className="sw-gal-card-stage-inner">
            {missing ? (
              <p className="flex h-full items-center justify-center px-4 text-center text-xs text-fu-muted">{missingMessage}</p>
            ) : (
              preview
            )}
          </div>
        </div>
        {copyCode ? (
          <div className="sw-gal-card-toolbar">
            <CopyReactButton code={copyCode} variant="gallery" label={`Copy the React code of ${title}`} />
          </div>
        ) : null}
      </div>
      <div className="sw-gal-card-meta">
        <span className="sw-gal-card-meta-title truncate">{title}</span>
        <span className="sw-gal-card-meta-system">{systemLabel(system)}</span>
        <span className="sw-gal-card-meta-right">
          <ReactAtomIcon />
          <span>{tierLabel(tier)}</span>
        </span>
      </div>
    </article>
  );
}

function ReactAtomIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden className="opacity-70">
      <circle cx="8" cy="8" r="1.35" fill="currentColor" />
      <ellipse cx="8" cy="8" rx="6" ry="2.3" fill="none" stroke="currentColor" strokeWidth="0.9" />
      <ellipse
        cx="8"
        cy="8"
        rx="6"
        ry="2.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        transform="rotate(60 8 8)"
      />
      <ellipse
        cx="8"
        cy="8"
        rx="6"
        ry="2.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        transform="rotate(120 8 8)"
      />
    </svg>
  );
}