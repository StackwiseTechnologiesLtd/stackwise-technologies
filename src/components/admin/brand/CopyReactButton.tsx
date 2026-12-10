"use client";

import { useToast } from "@/components/ToastProvider";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useCallback, useState } from "react";

export function CopyReactButton({
  code,
  compact = false,
  variant = "admin",
  label,
  className = "",
}: {
  code: string;
  compact?: boolean;
  variant?: "admin" | "gallery";
  label?: string;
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

  if (variant === "gallery") {
    const aria = label ?? (copied ? "Copied" : "Copy React code");
    return (
      <button
        type="button"
        data-no-click-sound="true"
        aria-label={aria}
        className={`flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[13px] text-[#202020]/70 transition-[background-color,color,transform] duration-150 hover:bg-black/[0.05] hover:text-[#202020] active:scale-[0.94] motion-reduce:transition-none ${className}`}
        onClick={() => void onCopy()}
      >
        <ReactMark className="size-3.5" />
        <span className="font-medium">{copied ? "Copied" : "React"}</span>
      </button>
    );
  }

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

function ReactMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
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
