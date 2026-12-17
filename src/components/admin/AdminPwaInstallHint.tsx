"use client";

import { ADMIN_BTN_GHOST, ADMIN_BTN_PRIMARY } from "@/lib/ui/admin";
import { useMediaQuery } from "@/lib/use-media-query";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useCallback, useState } from "react";

const DISMISS_KEY = "stackwise-admin-pwa-hint-dismissed";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function AdminPwaInstallHint() {
  const narrow = useMediaQuery("(max-width: 767px)");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);
  const [installed, setInstalled] = useState(false);

  useDeferredEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") setHidden(true);
    } catch {
      /* ignore */
    }
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
      return;
    }
    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      try {
        if (localStorage.getItem(DISMISS_KEY) !== "1") setHidden(false);
      } catch {
        setHidden(false);
      }
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  const dismiss = useCallback(() => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    dismiss();
  }, [deferred, dismiss]);

  if (!narrow || installed || hidden || !deferred) return null;

  return (
    <div className="border-b border-[var(--admin-border)] bg-[color-mix(in_srgb,var(--accent)_8%,var(--admin-canvas))] px-3 py-2.5 sm:px-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-snug text-foreground">
          Install <strong>Stackwise Admin</strong> for a full-screen app with your home-screen icon.
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className={ADMIN_BTN_PRIMARY} onClick={() => void install()}>
            Install
          </button>
          <button type="button" className={ADMIN_BTN_GHOST} onClick={dismiss}>
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}