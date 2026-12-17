"use client";

import {
  loadMarcThreads,
  mergeMarcThreadCatalog,
  marcThreadPreview,
  type MarcThread,
} from "@/lib/admin/marc-home-threads";
import { isServerConversationId, serverConversationPreview } from "@/lib/admin/marc-server-sync";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

type ServerConversation = {
  id: string;
  title: string;
  preview: string | null;
  messageCount: number;
  lastMessageAt: string;
  slackChannelId: string | null;
  slackContinueUrl: string | null;
  source: "slack" | "admin";
};

type SlackDelivery = {
  id: string;
  dedupeKey: string;
  deliveryKind: string;
  dayKey: string | null;
  bodyPreview: string | null;
  createdAt: string;
};

function formatDeliveryWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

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
  const [saved, setSaved] = useState<MarcThread[]>(() => loadMarcThreads());
  const [server, setServer] = useState<ServerConversation[]>([]);
  const [deliveries, setDeliveries] = useState<SlackDelivery[]>([]);
  const [ready, setReady] = useState(false);

  const loadServer = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/marc/conversations", { credentials: "include" });
      if (!res.ok) return;
      const json = (await res.json()) as { conversations?: ServerConversation[] };
      setServer(json.conversations ?? []);
    } catch {
      /* keep local-only */
    }
  }, []);

  const loadDeliveries = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/marc/deliveries?limit=30", { credentials: "include" });
      if (!res.ok) return;
      const json = (await res.json()) as { deliveries?: SlackDelivery[] };
      setDeliveries(json.deliveries ?? []);
    } catch {
      /* optional */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.all([loadServer(), loadDeliveries()]);
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadServer, loadDeliveries]);

  const threads = useMemo(() => {
    const local = mergeMarcThreadCatalog(saved);
    const serverIds = new Set(server.map((row) => row.id));
    const localOnly = local.filter(
      (row) => !isServerConversationId(row.id) && !serverIds.has(row.id),
    );
    const fromServer: MarcThread[] = server.map((row) => ({
      id: row.id,
      title: row.title,
      turns: row.messageCount > 0 ? [{ role: "marc", text: row.preview ?? "" }] : [],
      asked: null,
      channel: row.source,
      slackContinueUrl: row.slackContinueUrl,
    }));
    return [...fromServer, ...localOnly];
  }, [saved, server]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((thread) => {
      const serverRow = server.find((row) => row.id === thread.id);
      const preview = serverRow?.preview?.trim() || marcThreadPreview(thread);
      return thread.title.toLowerCase().includes(q) || preview.toLowerCase().includes(q);
    });
  }, [query, server, threads]);

  function openThread(thread: MarcThread) {
    if (isServerConversationId(thread.id)) {
      router.push(`/admin?conversation=${encodeURIComponent(thread.id)}`);
      return;
    }
    if (thread.turns.length === 0) {
      router.push(`/admin?thread=${encodeURIComponent(thread.id)}&draft=${encodeURIComponent(thread.title)}`);
      return;
    }
    router.push(`/admin?thread=${encodeURIComponent(thread.id)}`);
  }

  function refresh() {
    setSaved(loadMarcThreads());
    void loadServer();
    void loadDeliveries();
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
            Slack DMs and admin chat are stored server-side. Continue here or open the same thread in
            Slack.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-md border border-white/10 bg-[#171717] px-3 text-sm text-[#fafafa] hover:bg-[#222] sm:w-auto sm:min-h-9"
          onClick={() => router.push("/admin?new=1")}
        >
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
          Refresh
        </button>
      </div>

      {!ready ? (
        <p className="mt-8 text-sm text-[#737373]">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-sm text-[#737373]">No conversation matches that.</p>
      ) : (
        <ul className="mt-6 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0c0c0c]">
          {filtered.map((thread) => {
            const serverRow = server.find((row) => row.id === thread.id);
            const preview = serverRow
              ? serverConversationPreview({
                  id: serverRow.id,
                  title: serverRow.title,
                  slackChannelId: serverRow.slackChannelId,
                  slackThreadTs: null,
                  adminOwnerEmail: null,
                  lastMessageAt: serverRow.lastMessageAt,
                  createdAt: serverRow.lastMessageAt,
                  preview: serverRow.preview,
                  messageCount: serverRow.messageCount,
                })
              : marcThreadPreview(thread);
            return (
              <li key={thread.id} className="flex items-stretch">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3.5 text-left hover:bg-white/5"
                  onClick={() => openThread(thread)}
                >
                  <MiniSpark />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#fafafa]">
                        {thread.title}
                      </span>
                      {thread.channel === "slack" ? (
                        <span className="shrink-0 rounded-full border border-white/15 px-1.5 py-0.5 text-[10px] text-[#a3a3a3]">
                          Slack
                        </span>
                      ) : null}
                      {serverRow && serverRow.messageCount > 0 ? (
                        <span className="shrink-0 text-[10px] text-[#525252]">
                          {serverRow.messageCount} messages
                        </span>
                      ) : thread.turns.length > 0 ? (
                        <span className="shrink-0 text-[10px] text-[#525252]">
                          {thread.turns.length} local
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-[#8a8a8a]">
                      {preview}
                    </span>
                  </span>
                </button>
                {thread.slackContinueUrl ? (
                  <a
                    href={thread.slackContinueUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex shrink-0 touch-manipulation items-center border-l border-white/10 px-3 py-3 text-xs text-[#a3a3a3] hover:bg-white/5 hover:text-white sm:py-0"
                    onClick={(event) => event.stopPropagation()}
                  >
                    Open Slack
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <details className="mt-10 rounded-lg border border-white/10 bg-[#0c0c0c] open:bg-[#0c0c0c]">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-[#d4d4d4] hover:text-white">
          Slack delivery log
          <span className="ml-2 text-xs font-normal text-[#737373]">
            dedupe keys — use when debugging duplicate messages
          </span>
        </summary>
        {deliveries.length === 0 ? (
          <p className="border-t border-white/10 px-4 py-4 text-xs text-[#737373]">
            No deliveries recorded yet (or database not configured).
          </p>
        ) : (
          <div className="max-h-72 overflow-auto border-t border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-[#141414] text-[#8a8a8a]">
                <tr>
                  <th className="px-3 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium">Kind</th>
                  <th className="px-3 py-2 font-medium">Day</th>
                  <th className="px-3 py-2 font-medium">Dedupe key</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-[#a3a3a3]">
                {deliveries.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.03]">
                    <td className="whitespace-nowrap px-3 py-2 text-[#8a8a8a]">
                      {formatDeliveryWhen(row.createdAt)}
                    </td>
                    <td className="px-3 py-2">{row.deliveryKind}</td>
                    <td className="whitespace-nowrap px-3 py-2">{row.dayKey ?? "—"}</td>
                    <td className="max-w-[min(20rem,50vw)] truncate px-3 py-2 font-mono text-[10px] text-[#d4d4d4]" title={row.dedupeKey}>
                      {row.dedupeKey}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </div>
  );
}