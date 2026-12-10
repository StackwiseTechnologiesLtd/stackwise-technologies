"use client";

import type { ReactNode } from "react";

export function ComponentLibraryCard({
  title,
  description,
  preview,
  disabled,
  disabledMessage,
  onOpen,
}: {
  title: string;
  description?: string;
  preview: ReactNode;
  disabled?: boolean;
  disabledMessage?: ReactNode;
  onOpen: () => void;
}) {
  return (
    <article className="sw-gal-card">
      <button
        type="button"
        className="sw-gal-card-hit"
        disabled={disabled}
        onClick={() => {
          if (!disabled) onOpen();
        }}
      >
        <div className="sw-gal-card-tile">
          <div className="sw-gal-card-stage">
            <div className="sw-gal-card-stage-inner pointer-events-none select-none">
              {disabled ? (
                <p className="flex h-full items-center justify-center px-4 text-center text-xs text-[var(--sw-gal-mute)]">
                  {disabledMessage}
                </p>
              ) : (
                preview
              )}
            </div>
          </div>
        </div>
        <div className="sw-gal-card-meta">
          <span className="sw-gal-card-meta-title truncate">{title}</span>
          {description ? <span className="sw-gal-card-meta-desc line-clamp-2">{description}</span> : null}
        </div>
      </button>
    </article>
  );
}