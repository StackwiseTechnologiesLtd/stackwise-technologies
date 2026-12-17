"use client";

import { stackwisePlaygroundLayout } from "@/lib/admin/stackwise-playground-layout";
import { ADMIN_BTN_GHOST } from "@/lib/ui/admin";
import { useEffect, type ReactNode } from "react";

export function ComponentLibraryPlaygroundModal({
  open,
  slug,
  title,
  description,
  onClose,
  children,
}: {
  open: boolean;
  slug?: string;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const layout = stackwisePlaygroundLayout(slug ?? "");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label="Close playground"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="component-playground-title"
        className={`relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden rounded-none border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-2xl sm:h-auto sm:max-h-[min(92dvh,56rem)] sm:overflow-visible sm:rounded-2xl ${layout.dialogMaxWidth}`}
        style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
      >
        <header className="flex shrink-0 items-start gap-3 border-b border-[var(--admin-border)] px-4 py-3 sm:px-5 sm:py-4">
          <div className="min-w-0 flex-1">
            <h2 id="component-playground-title" className="text-base font-semibold text-foreground">
              {title}
            </h2>
            {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
          </div>
          <button type="button" className={`${ADMIN_BTN_GHOST} shrink-0`} onClick={onClose}>
            Close
          </button>
        </header>
        <div className={`min-h-0 flex-1 overscroll-contain sm:rounded-b-2xl ${layout.bodyClass}`}>
          <div className={`mx-auto flex w-full max-w-full justify-center ${layout.innerClass}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}