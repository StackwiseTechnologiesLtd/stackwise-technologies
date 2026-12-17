"use client";

import { EmailPreviewIframe } from "@/components/admin/EmailPreviewIframe";
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useCallback, useState } from "react";

type PreviewResponse = {
  subject: string;
  preheader: string;
  displayDate: string;
  html: string;
  text: string;
  stats: {
    dueToday: number;
    workToday: number;
    expired: number;
    upcoming: number;
    trending: number;
  };
  error?: string;
};

export function ContentCalendarEmailPreview() {
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/content-calendar/digest-preview");
      const data = (await res.json()) as PreviewResponse & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Preview failed");
      setPreview(data);
    } catch (e) {
      setPreview(null);
      setMessage(e instanceof Error ? e.message : "Preview failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function sendTest() {
    setSending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/content-calendar/digest-test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; to?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Send failed");
      setMessage(data.to ? `Test email sent to ${data.to}` : "Test email sent");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="email-preview" className="content-cal-email-preview">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--admin-border)] px-4 py-3 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Email preview</h2>
          <p className="mt-1 max-w-xl text-xs text-muted">
            This is how your daily digest looks in the inbox (sample data from your calendar right now).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ADMIN_BTN_SECONDARY} disabled={loading} onClick={() => void load()}>
            Refresh
          </button>
          <button
            type="button"
            className={ADMIN_BTN_PRIMARY}
            disabled={sending || loading || !preview}
            onClick={() => void sendTest()}
          >
            {sending ? "Sending…" : "Send test email"}
          </button>
        </div>
      </div>

      {message ? (
        <p className="border-b border-[var(--admin-border)] px-4 py-2 text-xs text-muted sm:px-5" aria-live="polite">
          {message}
        </p>
      ) : null}

      {loading ? (
        <p className="px-4 py-8 text-sm text-muted sm:px-5">Building preview…</p>
      ) : preview ? (
        <>
          <div className="border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] px-4 py-3 text-xs sm:px-5">
            <p>
              <span className="text-muted">Subject:</span>{" "}
              <span className="font-medium text-foreground">{preview.subject}</span>
            </p>
            <p className="mt-1">
              <span className="text-muted">Preheader:</span> {preview.preheader}
            </p>
            <p className="mt-1 text-muted">{preview.displayDate}</p>
          </div>
          <div className="content-cal-email-preview-frame-wrap bg-[#eef2f6] p-4 sm:p-6">
            <EmailPreviewIframe
              title="Daily digest email preview"
              className="content-cal-email-preview-frame mx-auto w-full max-w-[560px] rounded-lg border border-[var(--admin-border)] bg-white shadow-sm"
              sandbox=""
              html={preview.html}
            />
          </div>
        </>
      ) : (
        <p className="px-4 py-8 text-sm text-red-600 sm:px-5">{message ?? "No preview"}</p>
      )}
    </section>
  );
}