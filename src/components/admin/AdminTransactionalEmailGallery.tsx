"use client";

import { EmailPreviewIframe } from "@/components/admin/EmailPreviewIframe";
import { ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import type { EmailSampleId } from "@/lib/emails/email-sample-catalog";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import { useCallback, useState } from "react";

type SampleSummary = {
  id: EmailSampleId;
  label: string;
  description: string;
  previewWidth: number;
};

type SamplePreview = SampleSummary & {
  subject: string;
  preheader: string;
  html: string;
  text: string;
  fixtureNote: string;
};

export function AdminTransactionalEmailGallery() {
  const [catalog, setCatalog] = useState<SampleSummary[]>([]);
  const [selected, setSelected] = useState<EmailSampleId>("agency-attention");
  const [preview, setPreview] = useState<SamplePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    const res = await fetch("/api/admin/email-samples");
    const data = (await res.json()) as { samples?: SampleSummary[]; error?: string };
    if (!res.ok) throw new Error(data.error ?? "Could not load samples");
    setCatalog(data.samples ?? []);
  }, []);

  const loadPreview = useCallback(async (id: EmailSampleId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/email-samples?id=${encodeURIComponent(id)}`);
      const data = (await res.json()) as SamplePreview & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Preview failed");
      setPreview(data);
    } catch (e) {
      setPreview(null);
      setError(e instanceof Error ? e.message : "Preview failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useDeferredEffect(() => {
    void (async () => {
      try {
        await loadCatalog();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load catalog");
        setLoading(false);
      }
    })();
  }, [loadCatalog]);

  useDeferredEffect(() => {
    void loadPreview(selected);
  }, [selected, loadPreview]);

  const maxWidth = preview?.previewWidth ?? 560;

  return (
    <section id="transactional-email-samples" className="content-cal-email-preview">
      <div className="border-b border-[var(--admin-border)] px-4 py-3 sm:px-5">
        <h2 className="text-sm font-semibold text-foreground">Transactional email samples</h2>
        <p className="mt-1 max-w-2xl text-xs text-muted">
          Rendered in the browser only — no SMTP. Header uses your site icon URL; run{" "}
          <code className="text-foreground">npm run pwa:icons</code> after mark changes.
        </p>
      </div>

      <div className="border-b border-[var(--admin-border)] bg-[var(--admin-canvas)] px-4 py-3 sm:px-5">
        <div
          className="-mx-1 flex gap-2 overflow-x-auto pb-1 scrollbar-none"
          role="tablist"
          aria-label="Email templates"
        >
          {catalog.map((item) => {
            const active = item.id === selected;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`shrink-0 touch-manipulation rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? "border-accent/40 bg-accent/10 text-foreground"
                    : "border-[var(--admin-border)] text-muted hover:bg-[var(--admin-nav-hover)] hover:text-foreground"
                }`}
                onClick={() => setSelected(item.id)}
              >
                <span className="block font-semibold">{item.label}</span>
                <span className="mt-0.5 block max-w-[11rem] text-[10px] leading-snug opacity-80">
                  {item.description}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={ADMIN_BTN_SECONDARY}
            disabled={loading}
            onClick={() => void loadPreview(selected)}
          >
            Refresh preview
          </button>
          {preview?.fixtureNote ? (
            <span className="text-[11px] text-muted">{preview.fixtureNote}</span>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="px-4 py-6 text-sm text-red-600 sm:px-5">{error}</p>
      ) : loading && !preview ? (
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
          </div>
          <div className="content-cal-email-preview-frame-wrap bg-[#eef2f6] p-4 sm:p-6">
            <EmailPreviewIframe
              title={`${preview.label} email preview`}
              className="content-cal-email-preview-frame mx-auto w-full rounded-lg border border-[var(--admin-border)] bg-white shadow-sm"
              style={{ maxWidth }}
              html={preview.html}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}