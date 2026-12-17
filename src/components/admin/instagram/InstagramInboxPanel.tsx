"use client";

import { TablePagination } from "@/components/admin/TablePagination";
import { useToast } from "@/components/ToastProvider";
import type {
  InstagramConversation,
  InstagramInboxMessage,
} from "@/lib/instagram/types";
import { ADMIN_BTN_PRIMARY, ADMIN_INPUT } from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useMediaQuery } from "@/lib/use-media-query";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

const INBOX_NARROW_MEDIA = "(max-width: 1023px)";

const CONVERSATION_PAGE_SIZE = 20;
const MESSAGE_PAGE_SIZE = 50;

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function InstagramInboxPanel() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const narrow = useMediaQuery(INBOX_NARROW_MEDIA);
  const [conversations, setConversations] = useState<InstagramConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<InstagramInboxMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [compose, setCompose] = useState("");
  const [sending, setSending] = useState(false);
  const [conversationPage, setConversationPage] = useState(1);
  const [conversationTotal, setConversationTotal] = useState(0);
  const [conversationTotalPages, setConversationTotalPages] = useState(1);
  const [messagePage, setMessagePage] = useState(1);
  const [messageTotal, setMessageTotal] = useState(0);
  const [messageTotalPages, setMessageTotalPages] = useState(1);
  const [contactSearch, setContactSearch] = useState("");
  const [promoting, setPromoting] = useState(false);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams({
        page: String(conversationPage),
        limit: String(CONVERSATION_PAGE_SIZE),
      });
      const q = contactSearch.trim();
      if (q) params.set("q", q);
      const res = await fetch(`/api/admin/instagram/conversations?${params}`);
      if (!res.ok) throw new Error("Could not load conversations");
      const data = (await res.json()) as {
        conversations: InstagramConversation[];
        total: number;
        totalPages: number;
      };
      setConversations(data.conversations);
      setConversationTotal(data.total);
      setConversationTotalPages(data.totalPages);
      setSelectedId((prev) => {
        if (prev && data.conversations.some((c) => c.id === prev)) return prev;
        if (narrow) return prev;
        return data.conversations[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Load failed");
    } finally {
      setLoadingList(false);
    }
  }, [contactSearch, conversationPage, narrow, toast]);

  useDeferredEffect(() => {
    setConversationPage(1);
  }, [contactSearch]);

  const loadThread = useCallback(
    async (conversationId: string) => {
      setLoadingThread(true);
      try {
        const params = new URLSearchParams({
          page: String(messagePage),
          limit: String(MESSAGE_PAGE_SIZE),
        });
        const res = await fetch(
          `/api/admin/instagram/conversations/${conversationId}/messages?${params}`,
        );
        if (!res.ok) throw new Error("Could not load thread");
        const data = (await res.json()) as {
          messages: InstagramInboxMessage[];
          total: number;
          totalPages: number;
        };
        setMessages(data.messages);
        setMessageTotal(data.total);
        setMessageTotalPages(data.totalPages);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Load failed");
        setMessages([]);
      } finally {
        setLoadingThread(false);
      }
    },
    [messagePage, toast],
  );

  useDeferredEffect(() => {
    void loadList();
  }, [loadList]);

  useDeferredEffect(() => {
    const accountId = searchParams.get("accountId")?.trim();
    const participantIgsid = searchParams.get("participantIgsid")?.trim();
    if (!accountId || !participantIgsid) return;
    void (async () => {
      try {
        const qs = new URLSearchParams({ accountId, participantIgsid });
        const res = await fetch(`/api/admin/instagram/conversations?${qs}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          conversation?: InstagramConversation | null;
        };
        if (data.conversation?.id) setSelectedId(data.conversation.id);
      } catch {
        /* deep link optional */
      }
    })();
  }, [searchParams]);

  useDeferredEffect(() => {
    setMessagePage(1);
  }, [selectedId]);

  useDeferredEffect(() => {
    if (selectedId) void loadThread(selectedId);
  }, [selectedId, loadThread]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !compose.trim()) return;
    setSending(true);
    try {
      const res = await fetch(
        `/api/admin/instagram/conversations/${selectedId}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: compose.trim() }),
        },
      );
      const data = (await res.json()) as { error?: string; hint?: string; dryRun?: boolean };
      if (!res.ok) {
        throw new Error(
          [data.error, data.hint].filter(Boolean).join(" — ") || "Send failed",
        );
      }
      setCompose("");
      if (data.dryRun) {
        toast.toast("Dry run: message stored but not sent to Meta.");
      } else {
        toast.toast("Message sent.");
      }
      await loadThread(selectedId);
      await loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const showList = !narrow || !selectedId;
  const showThread = !narrow || Boolean(selectedId);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        People are grouped by Instagram @username on each connected account (one row per contact).
        Only campaign triggers and replies in that thread are stored. Replies must fall inside
        Meta’s messaging window.
      </p>

      <div className="grid min-h-[28rem] gap-4 lg:grid-cols-[minmax(12rem,16rem)_1fr]">
        {showList ? (
        <aside className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)]">
          <div className="space-y-2 border-b border-[var(--admin-border)] px-3 py-2">
            <p className="text-xs font-medium text-muted">Contacts</p>
            <input
              type="search"
              placeholder="Search @username…"
              className={`${ADMIN_INPUT} py-1.5 text-sm`}
              value={contactSearch}
              onChange={(e) => setContactSearch(e.target.value)}
            />
          </div>
          <ul className="max-h-[26rem] overflow-y-auto">
            {loadingList ? (
              <li className="px-3 py-4 text-sm text-muted">Loading…</li>
            ) : conversations.length === 0 ? (
              <li className="px-3 py-4 text-sm text-muted">
                No campaign threads yet. Someone must message your keyword first.
              </li>
            ) : (
              conversations.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={`w-full border-b border-[var(--admin-border)] px-3 py-3 text-left text-sm transition-colors hover:bg-[var(--admin-nav-hover)] touch-manipulation min-h-[3.25rem] ${
                      selectedId === c.id ? "bg-[var(--admin-nav-hover)]" : ""
                    }`}
                    onClick={() => setSelectedId(c.id)}
                  >
                    <span className="block font-medium">
                      {c.participantUsername ? `@${c.participantUsername}` : c.participantIgsid}
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted">
                      {c.lastMessagePreview || "—"}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-muted">
                      {formatWhen(c.lastMessageAt)}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
          <div className="border-t border-[var(--admin-border)] p-2">
            <TablePagination
              currentPage={conversationPage}
              totalPages={conversationTotalPages}
              totalItems={conversationTotal}
              pageSize={CONVERSATION_PAGE_SIZE}
              onPageChange={setConversationPage}
            />
          </div>
        </aside>
        ) : null}

        {showThread ? (
        <section className="flex min-h-[28rem] flex-col rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--admin-panel-inset)]">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--admin-border)] px-4 py-3">
                {narrow ? (
                  <button
                    type="button"
                    className="mr-1 grid size-10 shrink-0 place-items-center rounded-lg border border-[var(--admin-border)] text-muted touch-manipulation hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
                    aria-label="Back to contacts"
                    onClick={() => setSelectedId(null)}
                  >
                    ‹
                  </button>
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {selected.participantUsername
                      ? `@${selected.participantUsername}`
                      : selected.participantIgsid}
                  </p>
                  <p className="text-xs text-muted">IGSID {selected.participantIgsid}</p>
                </div>
                <button
                  type="button"
                  disabled={promoting}
                  className={`${ADMIN_BTN_PRIMARY} w-full sm:w-auto`}
                  onClick={() => {
                    void (async () => {
                      setPromoting(true);
                      try {
                        const res = await fetch(
                          `/api/admin/instagram/conversations/${selected.id}/promote-crm`,
                          { method: "POST" },
                        );
                        const data = (await res.json()) as {
                          error?: string;
                          crmHref?: string;
                        };
                        if (!res.ok) throw new Error(data.error ?? "Promote failed");
                        toast.success("Promoted to CRM");
                        if (data.crmHref) {
                          window.open(data.crmHref, "_blank", "noopener,noreferrer");
                        }
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : "Promote failed");
                      } finally {
                        setPromoting(false);
                      }
                    })();
                  }}
                >
                  {promoting ? "Promoting…" : "Promote to CRM"}
                </button>
              </div>
              <ul className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
                {loadingThread ? (
                  <li className="text-sm text-muted">Loading messages…</li>
                ) : messages.length === 0 ? (
                  <li className="text-sm text-muted">No messages in this thread yet.</li>
                ) : (
                  messages.map((m) => (
                    <li
                      key={m.id}
                      className={`flex ${m.direction === "outbound" ? "justify-end" : "justify-start"}`}
                    >
                      <MessageBubble message={m} />
                    </li>
                  ))
                )}
              </ul>
              {messageTotal > MESSAGE_PAGE_SIZE ? (
                <div className="border-t border-[var(--admin-border)] px-3 py-2">
                  <p className="mb-2 text-center text-[10px] text-muted">
                    Page {messagePage}: newer ← → older messages
                  </p>
                  <TablePagination
                    currentPage={messagePage}
                    totalPages={messageTotalPages}
                    totalItems={messageTotal}
                    pageSize={MESSAGE_PAGE_SIZE}
                    onPageChange={setMessagePage}
                  />
                </div>
              ) : null}
              <form
                onSubmit={sendReply}
                className="flex flex-col gap-2 border-t border-[var(--admin-border)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row"
              >
                <textarea
                  value={compose}
                  onChange={(e) => setCompose(e.target.value)}
                  rows={2}
                  placeholder="Reply within the messaging window…"
                  className={`min-h-[2.5rem] flex-1 resize-y ${ADMIN_INPUT}`}
                />
                <button
                  type="submit"
                  disabled={sending || !compose.trim()}
                  className={`w-full sm:w-auto sm:self-end ${ADMIN_BTN_PRIMARY}`}
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              </form>
            </>
          ) : (
            <p className="flex flex-1 items-center justify-center text-sm text-muted">
              Select a conversation
            </p>
          )}
        </section>
        ) : null}
      </div>
    </div>
  );
}

function MessageBubble({ message: m }: { message: InstagramInboxMessage }) {
  const failed = m.sendStatus === "failed";
  return (
    <div
      className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
        m.direction === "outbound"
          ? failed
            ? "border border-red-500/40 bg-red-500/10"
            : "bg-accent/20"
          : "border border-[var(--admin-border)] bg-[var(--admin-canvas)]"
      }`}
    >
      <p className="whitespace-pre-wrap">{m.bodyText ?? ""}</p>
      <p className="mt-1 text-[10px] text-muted">
        {formatWhen(m.createdAt)}
        {m.direction === "outbound" && m.sendStatus ? ` · ${m.sendStatus}` : ""}
        {failed && m.errorDetail ? ` — ${m.errorDetail}` : ""}
        {m.deliveryId ? " · automation" : ""}
      </p>
    </div>
  );
}