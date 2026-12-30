"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useDeferredEffect } from "@/lib/use-deferred-effect";
import type { BrandAssetStorage, BrandGuidelines } from "@/lib/branding/types";
import {
  CONTENT_CALENDAR_LINK_TYPE,
  CONTENT_CALENDAR_MAX_BYTES,
} from "@/lib/content-calendar/media-storage";
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY } from "@/lib/ui/admin";
import { StackwiseFilePicker } from "@/components/stackwise";
import { useToast } from "@/components/ToastProvider";

type AssetSlot = {
  path: string;
  label: string;
  source: "config" | "standard";
  status: "database" | "linked" | "repo" | "missing";
  uploaded: boolean;
  repoAssets?: boolean;
  externalUrl: string | null;
  byteSize: number | null;
  contentType: string | null;
  assetStorage: "r2" | "database" | "link" | null;
};

function slotStatusLabel(slot: AssetSlot): string {
  if (slot.status === "linked") return "Linked";
  if (slot.status === "database") {
    return slot.assetStorage === "r2" ? "In R2" : "In database";
  }
  if (slot.status === "repo") return "In repo";
  return "Missing";
}

type EditorProps = {
  slug: string;
};

export function BrandGuidelinesAdminEditor({ slug }: EditorProps) {
  const toast = useToast();
  const [brand, setBrand] = useState<BrandGuidelines | null>(null);
  const [published, setPublished] = useState(false);
  const [assetSlots, setAssetSlots] = useState<AssetSlot[]>([]);
  const [storage, setStorage] = useState<BrandAssetStorage>("code");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [repoImportAvailable, setRepoImportAvailable] = useState(false);
  const [importing, setImporting] = useState(false);
  const [busySlot, setBusySlot] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/admin/brand-guidelines/${slug}`);
      if (!res.ok) throw new Error("Could not load brand");
      const data = (await res.json()) as {
        brand: BrandGuidelines;
        storage: BrandAssetStorage;
        published: boolean;
        assetSlots: AssetSlot[];
        repoImportAvailable?: boolean;
      };
      setBrand(data.brand);
      setStorage(data.storage);
      setPublished(data.published);
      setAssetSlots(data.assetSlots);
      setRepoImportAvailable(Boolean(data.repoImportAvailable));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Load failed");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [slug, toast]);

  useDeferredEffect(() => {
    void load();
  }, [load]);

  async function saveConfig() {
    if (!brand) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/brand-guidelines/${slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published, config: brand }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Save failed");
      }
      const data = (await res.json()) as { importedFromRepo?: boolean };
      toast.toast(
        data.importedFromRepo
          ? "Saved to database (imported from repo — portal now uses DB config when published)"
          : "Brand guidelines saved",
      );
      await load(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function postAsset(form: FormData, successMessage: string) {
    const res = await fetch(`/api/admin/brand-guidelines/${slug}/assets`, {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error ?? "Upload failed");
    }
    toast.toast(successMessage);
    await load(true);
  }

  async function uploadAsset(assetPath: string, files: FileList) {
    const file = files[0];
    if (!file) return;
    if (files.length > 1) {
      toast.toast("One file per asset slot — using the first file only");
    }
    setBusySlot(assetPath);
    try {
      const form = new FormData();
      form.set("assetPath", assetPath);
      form.set("file", file);
      await postAsset(form, `Uploaded ${assetPath}`);
    } finally {
      setBusySlot(null);
    }
  }

  async function linkAsset(assetPath: string, url: string) {
    setBusySlot(assetPath);
    try {
      const form = new FormData();
      form.set("assetPath", assetPath);
      form.set("url", url);
      await postAsset(form, `Linked ${assetPath}`);
    } finally {
      setBusySlot(null);
    }
  }

  async function removeAsset(assetPath: string) {
    setBusySlot(assetPath);
    try {
      const res = await fetch(
        `/api/admin/brand-guidelines/${slug}/assets?assetPath=${encodeURIComponent(assetPath)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Remove failed");
      }
      toast.toast(`Removed ${assetPath}`);
      await load(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Remove failed");
    } finally {
      setBusySlot(null);
    }
  }

  async function importRepoAssets() {
    setImporting(true);
    const attempted: string[] = [];
    let imported = 0;
    let skipped = 0;
    const failed: { path: string; error: string }[] = [];
    try {
      for (;;) {
        const res = await fetch(
          `/api/admin/brand-guidelines/${slug}/assets/import-repo`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ limit: 20, skipPaths: attempted }),
          },
        );
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? "Import failed");
        }
        const data = (await res.json()) as {
          imported: number;
          importedPaths: string[];
          skipped: number;
          failed: { path: string; error: string }[];
          remaining: number;
        };
        imported += data.imported;
        skipped = data.skipped;
        failed.push(...data.failed);
        attempted.push(...data.importedPaths, ...data.failed.map((f) => f.path));
        if (data.remaining <= 0) break;
      }
      toast.toast(
        `Repo import: ${imported} imported, ${skipped} already stored, ${failed.length} failed`,
      );
      if (failed.length > 0) {
        toast.error(
          `Could not import: ${failed.map((f) => f.path).join(", ")}`,
        );
      }
      await load(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  function patchBrand(patch: Partial<BrandGuidelines>) {
    setBrand((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  if (loading) {
    return <p className="text-sm text-muted">Loading…</p>;
  }
  if (!brand) {
    return <p className="text-sm text-muted">Brand not found.</p>;
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/admin/brand-guidelines" className="text-sm text-muted underline">
          ← All brands
        </Link>
        <Link
          href={`/branding/${slug}`}
          className="text-sm underline"
          target="_blank"
          rel="noreferrer"
        >
          Preview portal
        </Link>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          Published (visible to customers on picker)
        </label>
        <button
          type="button"
          className={ADMIN_BTN_PRIMARY}
          disabled={saving}
          onClick={() => void saveConfig()}
        >
          {saving ? "Saving…" : storage === "code" ? "Save to database" : "Save"}
        </button>
      </div>

      {storage === "code" ? (
        <p className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm text-muted">
          This brand is loaded from the repository. Edits apply in this form only until you save —
          saving copies the config into the database. Assets still live under{" "}
          <code className="text-xs">public/branding/{slug}/</code> until you import, upload, or
          link replacements below (that imports the brand to the database automatically, and
          un-migrated assets keep serving from the repo in the meantime).
        </p>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Identity</h2>
        <label className="flex flex-col gap-1 text-sm">
          Display name
          <input
            className="rounded border border-[var(--admin-border)] px-3 py-2"
            value={brand.name}
            onChange={(e) => patchBrand({ name: e.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Hero title
          <input
            className="rounded border border-[var(--admin-border)] px-3 py-2"
            value={brand.heroTitle}
            onChange={(e) => patchBrand({ heroTitle: e.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Hero subtitle
          <textarea
            className="min-h-[4rem] rounded border border-[var(--admin-border)] px-3 py-2"
            value={brand.heroSubtitle}
            onChange={(e) => patchBrand({ heroSubtitle: e.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Introduction body
          <textarea
            className="min-h-[8rem] rounded border border-[var(--admin-border)] px-3 py-2"
            value={brand.introduction.body}
            onChange={(e) =>
              setBrand((prev) =>
                prev
                  ? {
                      ...prev,
                      introduction: { ...prev.introduction, body: e.target.value },
                    }
                  : prev,
              )
            }
          />
        </label>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Core colors</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {brand.colors.palette.swatches.map((swatch, index) => (
            <div
              key={swatch.name}
              className="flex flex-col gap-2 rounded border border-[var(--admin-border)] p-3 text-sm"
            >
              <span className="font-medium">{swatch.name}</span>
              <label className="flex flex-col gap-1">
                HEX
                <input
                  className="rounded border border-[var(--admin-border)] px-2 py-1 font-mono"
                  value={swatch.hex}
                  onChange={(e) => {
                    const hex = e.target.value;
                    setBrand((prev) => {
                      if (!prev) return prev;
                      const swatches = [...prev.colors.palette.swatches];
                      swatches[index] = { ...swatches[index], hex };
                      return {
                        ...prev,
                        colors: {
                          ...prev.colors,
                          palette: { ...prev.colors.palette, swatches },
                        },
                      };
                    });
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Assets</h2>
          {repoImportAvailable ? (
            <button
              type="button"
              className={ADMIN_BTN_SECONDARY}
              disabled={importing}
              onClick={() => void importRepoAssets()}
            >
              {importing ? "Importing repo assets…" : "Import repo assets to R2"}
            </button>
          ) : null}
        </div>
        <p className="text-sm text-muted">
          Upload a file (stored in R2) or add an https link per asset slot.
          Slots still marked “In repo” serve from{" "}
          <code className="text-xs">public/branding/{slug}/</code> until they
          are imported, uploaded, or linked — after that, the repo files can
          be deleted.
        </p>
        <ul className="flex flex-col gap-3">
          {assetSlots.map((slot) => (
            <li
              key={slot.path}
              className="flex flex-col gap-2 rounded border border-[var(--admin-border)] px-3 py-2 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{slot.label}</p>
                  <p className="font-mono text-xs text-muted">{slot.path}</p>
                </div>
                <span
                  className={
                    slot.status === "database" || slot.status === "linked"
                      ? "text-emerald-600"
                      : "text-muted"
                  }
                >
                  {slotStatusLabel(slot)}
                </span>
              </div>
              <StackwiseFilePicker
                assets={
                  slot.uploaded
                    ? [
                        {
                          id: slot.path,
                          contentType:
                            slot.status === "linked"
                              ? CONTENT_CALENDAR_LINK_TYPE
                              : (slot.contentType ?? "application/octet-stream"),
                          filename:
                            slot.externalUrl ?? slot.path.split("/").pop() ?? slot.path,
                          byteSize: slot.byteSize ?? 0,
                        },
                      ]
                    : []
                }
                assetUrl={() => `/api/branding/assets/${slug}/${slot.path}`}
                uploading={busySlot === slot.path}
                maxBytes={CONTENT_CALENDAR_MAX_BYTES}
                accept="*/*"
                pasteToUpload={false}
                onUploadFiles={(files) =>
                  uploadAsset(slot.path, files).catch((err) =>
                    toast.error(err instanceof Error ? err.message : "Upload failed"),
                  )
                }
                onAddLink={(url) =>
                  linkAsset(slot.path, url).catch((err) => {
                    toast.error(err instanceof Error ? err.message : "Link failed");
                    throw err;
                  })
                }
                onRemove={() => removeAsset(slot.path)}
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Advanced config</h2>
        <p className="text-sm text-muted">
          Full portal JSON (nav, exports, tone). Edit only if you know the Opsis-shaped schema.
        </p>
        <textarea
          className="min-h-[240px] rounded border border-[var(--admin-border)] px-3 py-2 font-mono text-xs"
          value={JSON.stringify(brand, null, 2)}
          onChange={(e) => {
            try {
              const parsed = JSON.parse(e.target.value) as BrandGuidelines;
              setBrand(parsed);
            } catch {
              /* wait for valid JSON */
            }
          }}
        />
      </section>
    </div>
  );
}
