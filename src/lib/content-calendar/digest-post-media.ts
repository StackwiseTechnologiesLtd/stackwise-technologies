import {
  assetLinkUrl,
  displayAssetName,
  getAssetUiKind,
  isAttachmentListAsset,
  isGalleryImageAsset,
  isUrlLikelyImage,
} from "@/lib/content-calendar/asset-ui";
import { digestAssetPublicUrl } from "@/lib/content-calendar/digest-asset-url";
import { isContentCalendarLinkAsset } from "@/lib/content-calendar/media-storage";
import type { ContentCalendarAsset } from "@/lib/content-calendar/types";

export type DigestReferenceLink = {
  label: string;
  href: string;
  kind: "link" | "pdf" | "video" | "audio" | "file";
};

export type DigestPostMedia = {
  thumbnailUrl: string | null;
  imageUrls: string[];
  references: DigestReferenceLink[];
  postUrl: string;
};

const MAX_EMAIL_IMAGES = 3;
const MAX_REFERENCE_LINKS = 6;

function emailImageUrl(
  baseUrl: string,
  asset: ContentCalendarAsset,
): string | null {
  if (isContentCalendarLinkAsset(asset.contentType) && isUrlLikelyImage(asset.filename)) {
    return assetLinkUrl(asset.filename);
  }
  if (!asset.hasR2 && !asset.hasDevBlob) return null;
  if (!asset.contentType.startsWith("image/")) return null;
  return digestAssetPublicUrl(baseUrl, asset.id);
}

function referenceHref(baseUrl: string, asset: ContentCalendarAsset): string | null {
  if (isContentCalendarLinkAsset(asset.contentType)) {
    return assetLinkUrl(asset.filename);
  }
  return digestAssetPublicUrl(baseUrl, asset.id);
}

export function buildDigestPostMedia(
  postId: string,
  assets: ContentCalendarAsset[],
  baseUrl: string,
): DigestPostMedia {
  const base = baseUrl.replace(/\/$/, "");
  const postUrl = `${base}/admin/content-calendar?post=${encodeURIComponent(postId)}`;
  const sorted = [...assets].sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));

  const imageUrls: string[] = [];
  for (const asset of sorted) {
    if (!isGalleryImageAsset(asset)) continue;
    const url = emailImageUrl(base, asset);
    if (url) imageUrls.push(url);
    if (imageUrls.length >= MAX_EMAIL_IMAGES) break;
  }

  const references: DigestReferenceLink[] = [];
  for (const asset of sorted) {
    if (!isAttachmentListAsset(asset)) continue;
    const kind = getAssetUiKind(asset.contentType, asset.filename);
    const uiKind =
      kind === "link"
        ? "link"
        : kind === "pdf"
          ? "pdf"
          : kind === "video"
            ? "video"
            : kind === "audio"
              ? "audio"
              : "file";
    const href = referenceHref(base, asset);
    if (!href) continue;
    references.push({
      label: displayAssetName(asset.filename, kind),
      href,
      kind: uiKind,
    });
    if (references.length >= MAX_REFERENCE_LINKS) break;
  }

  return {
    thumbnailUrl: imageUrls[0] ?? null,
    imageUrls,
    references,
    postUrl,
  };
}