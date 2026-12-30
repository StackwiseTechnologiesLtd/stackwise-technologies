import type { BrandGuidelines, BrandImageSet } from "../types";

export type BrandAssetSlot = {
  path: string;
  label: string;
  /** `config` paths are referenced by the portal; `standard` are generic upload slots. */
  source: "config" | "standard";
};

/** Standard asset paths for a DB-backed brand (upload slots in admin). */
export function standardBrandAssetPaths(slug: string): { path: string; label: string }[] {
  const p = (segment: string, label: string) => ({
    path: segment,
    label,
  });
  return [
    p("brand-fonts.css", "Web fonts CSS"),
    p(`exports/logotype/${slug}-logotype-primary.svg`, "Logotype (dark)"),
    p(`exports/logotype/${slug}-logotype-white.svg`, "Logotype (white)"),
    p(`exports/isotype/${slug}-isotype-primary.svg`, "Isotype (color)"),
    p(`exports/isotype/${slug}-isotype-white.svg`, "Isotype (white)"),
    p(`exports/isotype/${slug}-isotype-black.svg`, "Isotype (black)"),
    p(`exports/app-icons/svg/${slug}-favicon.svg`, "Favicon SVG"),
    p(`${slug}-introduction.avif`, "Introduction hero (AVIF)"),
    p(`${slug}-introduction-800.avif`, "Introduction hero 800w"),
    p(`${slug}-introduction-1600.avif`, "Introduction hero 1600w"),
    p(`${slug}-linkedin-header.avif`, "LinkedIn header (AVIF)"),
    p(`${slug}-linkedin-header-800.avif`, "LinkedIn header 800w"),
    p(`${slug}-linkedin-header-1600.avif`, "LinkedIn header 1600w"),
    p(`exports/applications/${slug}-linkedin-header.png`, "LinkedIn header PNG export"),
    p("preview-fonts/display.ttf", "Display font file"),
  ];
}

function swapExtension(path: string, extension: string): string {
  const dot = path.lastIndexOf(".");
  return dot === -1 ? `${path}.${extension}` : `${path.slice(0, dot)}.${extension}`;
}

/**
 * Every asset path the portal can request for a brand: config references
 * (including the download-format swaps the UI offers) plus the standard
 * upload slots, deduped. Config labels win over standard labels.
 */
export function collectBrandAssetSlots(brand: BrandGuidelines): BrandAssetSlot[] {
  const slots = new Map<string, BrandAssetSlot>();
  const add = (path: string | undefined, label: string, source: BrandAssetSlot["source"] = "config") => {
    const normalized = path?.trim().replace(/^\/+/, "");
    if (!normalized || slots.has(normalized)) return;
    slots.set(normalized, { path: normalized, label, source });
  };
  /**
   * Image download bars offer a PNG<->AVIF swap of the download path.
   * (SVG exports also offer PNG in the UI, but no PNG renditions exist in
   * the repo today, so those are not migration slots.)
   */
  const addDownloadable = (path: string | undefined, label: string) => {
    add(path, label);
    if (!path) return;
    if (/\.png$/i.test(path)) add(swapExtension(path, "avif"), `${label} (AVIF)`);
    if (/\.avif$/i.test(path)) add(swapExtension(path, "png"), `${label} (PNG)`);
  };
  const addImageSet = (image: BrandImageSet, label: string) => {
    add(`${image.baseName}.avif`, `${label} (AVIF)`);
    add(`${image.baseName}-800.avif`, `${label} 800w`);
    add(`${image.baseName}-1600.avif`, `${label} 1600w`);
    addDownloadable(
      `exports/applications/${image.baseName}.png`,
      `${label} download`,
    );
  };

  add(brand.theme.stylesheet, "Web fonts CSS");
  add("brand-fonts.css", "Web fonts CSS");

  addImageSet(brand.introduction.heroImage, "Introduction hero");
  addImageSet(brand.marks.logotypeScale.heroImage, "Logotype scale hero");
  add(brand.marks.colorVersions.blackLogotype, "Black logotype");
  add(brand.marks.colorVersions.whiteLogotype, "White logotype");

  add(brand.typography.typeSystem.fontDownloadPath, "Display font download");

  const social = brand.applications.social;
  add(`${social.linkedinHeader.baseName}.avif`, "LinkedIn header (AVIF)");
  add(`${social.linkedinHeader.baseName}-800.avif`, "LinkedIn header 800w");
  add(`${social.linkedinHeader.baseName}-1600.avif`, "LinkedIn header 1600w");
  addDownloadable(social.linkedinHeaderDownloadPath, "LinkedIn header download");
  for (const [color, asset] of Object.entries(social.profileAssets)) {
    add(asset.pfpSvg, `Profile picture ${color} (SVG)`);
    add(asset.pfpPng, `Profile picture ${color} (PNG)`);
  }

  for (const image of brand.applications.brandInUse.images) {
    addImageSet(image, image.alt);
  }
  for (const image of brand.applications.material.images) {
    addImageSet(image, image.alt);
  }
  addImageSet(brand.applications.recognition.image, brand.applications.recognition.image.alt);

  for (const group of brand.exports.groups) {
    for (const asset of group.assets) {
      add(asset.path, `${group.title}: ${asset.label}`);
      if (asset.previewId) {
        for (const width of [400, 800, 1600] as const) {
          add(
            `previews/${asset.previewId}-${width}.webp`,
            `${group.title}: ${asset.label} preview ${width}w`,
          );
        }
      }
    }
  }

  add("preview-fonts/display.ttf", "Display font file", "standard");
  for (const slot of standardBrandAssetPaths(brand.slug)) {
    add(slot.path, slot.label, "standard");
  }

  return [...slots.values()];
}

/** R2 object key for a brand asset in the shared content-calendar bucket. */
export function brandAssetR2Key(slug: string, assetPath: string): string {
  return `branding/${slug}/${assetPath.replace(/^\/+/, "")}`;
}

/** Relative asset path under a brand, or null when unsafe/invalid. */
export function normalizeBrandAssetPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const path = value.trim().replace(/^\/+/, "");
  if (!path || path.length > 512) return null;
  if (path.includes("\\") || path.includes("\0")) return null;
  const segments = path.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === "..")) {
    return null;
  }
  return path;
}

/** External asset links must be plain https URLs. Returns normalized URL or null. */
export function parseExternalBrandAssetUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !url.hostname) return null;
    if (url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

const CONTENT_TYPES: Record<string, string> = {
  avif: "image/avif",
  css: "text/css",
  gif: "image/gif",
  ico: "image/x-icon",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  pdf: "application/pdf",
  png: "image/png",
  svg: "image/svg+xml",
  ttf: "font/ttf",
  webp: "image/webp",
  woff: "font/woff",
  woff2: "font/woff2",
  zip: "application/zip",
};

export function contentTypeForBrandAssetPath(path: string): string {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  return CONTENT_TYPES[extension] ?? "application/octet-stream";
}
