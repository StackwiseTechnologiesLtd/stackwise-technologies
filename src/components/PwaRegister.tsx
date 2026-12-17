"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function PwaRegister() {
  const pathname = usePathname();
  const registeredRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    const path = pathname ?? "";
    const pwaSurface =
      path.startsWith("/admin") ||
      path.startsWith("/delivery") ||
      path.startsWith("/pay");
    if (!pwaSurface) return;
    if (registeredRef.current) return;
    registeredRef.current = true;
    void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      registeredRef.current = false;
    });
  }, [pathname]);

  return null;
}