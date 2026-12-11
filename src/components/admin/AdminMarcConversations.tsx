"use client";

import {
  loadMarcThreads,
  mergeMarcThreadCatalog,
  marcThreadPreview,
  type MarcThread,
} from "@/lib/admin/marc-home-threads";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

function MiniSpark() {
  const rays = ["#fb7185", "#e879f9", "#818cf8", "#fbbf24", "#fb923c", "#c084fc", "#38bdf8", "#f472b6"];
  return (
    <svg viewBox="0 0 64 64" className="size-4 shrink-0" aria-hidden>
      {rays.map((color, index) => (
        <rect
          key={color}
          x="28.5"
          y="6"
          width="7"
          height="20"
          rx="3.5"
          fill={color}
          transform={`rotate(${index * 45} 32 32)`}
        />
      ))}
    </svg>
  );
}

export function AdminMarcConversations() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<MarcThread[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSaved(loadMarcThreads());
    setReady(true);
  }, []);

  const threads = useMemo(() => mergeMarcThreadCatalog(saved), [saved]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (thread) =>
        thread.title.toLowerCase().includes(q) ||
        marcThreadPreview(thread).toLowerCase().includes(q),
    );
  }, [query, threads]);

  function openThread(thread: MarcThread) {
    if (thread.turns.length === 0) {
      router.push(`/admin?thread=${encodeURIComponent(thread.id)}&draft=${encodeURIComponent(thread.title)}`);
      return;
    }
    router.push(`/admin?thread=${encodeURIComponent(thread.id)}`);
  }

  function refresh() {
    setSaved(loadMarcThreads());
  }

  return (
    <div className="mx-auto flex w-full max-w-[920px] flex-col pb-16 text-[#fafafa]">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-6">
        <div>
          <Link href="/admin" className="text-xs text-[#737373] hover:text-[#fafafa]">
            ← Home
          </Link>
          <h1 className="mt-2 text-2xl font-medium text-white">Conversations with Marc</h1>
          <p className="mt-1 text-sm text-[#8a8a8a]">
            Open any thread to continue in the side panel on Home.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-white/10 bg-[#171717] px-3 text-sm text-[#fafafa] hover:bg-[#222]"
          onClick={() => router.push("/admin?new=1")}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          New chat
        </button>
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
          className="h-9 min-w-[min(100%,16rem)] flex-1 rounded-lg border border-white/10 bg-[#171717] px-3 text-sm text-white outline-none placeholder:text-[#6f6f6f]"
        />
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/10 px-3 text-sm text-[#8d8d8d] hover:border-white/20 hover:text-white"
          onClick={refresh}
        >
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
            <path d="M8 16H3v5" />
          </svg>
          Refresh
        </button>
      </div>

      {!ready ? (
        <p className="mt-8 text-sm text-[#737373]">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-sm text-[#737373]">No conversation matches that.</p>
      ) : (
        <ul className="mt-6 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0c0c0c]">
          {filtered.map((thread) => (
            <li key={thread.id}>
              <button
                type="button"
                className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-white/5"
                onClick={() => openThread(thread)}
              >
                <MiniSpark />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-[#fafafa]">{thread.title}</span>
                    {thread.favorite ? (
                      <span className="shrink-0 text-[10px] text-[#f5d76e]">Favorite</span>
                    ) : null}
                    {thread.turns.length > 0 ? (
                      <span className="shrink-0 text-[10px] text-[#525252]">
                        {thread.turns.length} message{thread.turns.length === 1 ? "" : "s"}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-[#8a8a8a]">
                    {marcThreadPreview(thread)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}