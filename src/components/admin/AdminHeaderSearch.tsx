"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ADMIN_INPUT } from "@/lib/ui/admin";

export function AdminHeaderSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");

  const goSearch = useCallback(
    (raw: string) => {
      const q = raw.trim();
      if (q.length < 2) return;
      router.push(`/admin/search?q=${encodeURIComponent(q)}`);
    },
    [router],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      className="hidden min-w-0 flex-1 max-w-xs sm:block md:max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        goSearch(value);
      }}
    >
      <label className="sr-only" htmlFor="admin-header-search">
        Search agency
      </label>
      <input
        id="admin-header-search"
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search… ⌘K"
        className={`${ADMIN_INPUT} h-8 py-1 text-xs`}
        autoComplete="off"
      />
    </form>
  );
}