"use client";

import { useToast } from "@/components/ToastProvider";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useCallback, useState } from "react";

export function CopyReactButton({
  code,
  compact = false,
  className = "",
}: {
  code: string;
  compact?: boolean;
  className?: string;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("React component copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }, [code, toast]);

  if (compact) {
    return (
      <button
        type="button"
        className={`grid size-8 place-items-center rounded-md border border-[var(--admin-border)] bg-[var(--admin-surface)]/90 text-muted shadow-sm backdrop-blur-sm hover:text-foreground ${className}`}
        aria-label={copied ? "Copied" : "Copy React code"}
        title="Copy React"
        onClick={() => void onCopy()}
      >
        {copied ? (
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect width="14" height="14" x="8" y="8" rx="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
          </svg>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`${ADMIN_BTN_SECONDARY} gap-2 !text-xs ${className}`}
      onClick={() => void onCopy()}
    >
      {copied ? "Copied" : "Copy React"}
      <svg viewBox="0 0 24 24" className="size-3.5 opacity-70" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <rect width="14" height="14" x="8" y="8" rx="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      </svg>
    </button>
  );
}
