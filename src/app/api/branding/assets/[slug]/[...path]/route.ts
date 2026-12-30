import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDatabaseAsset } from "@/lib/branding/db/repository";
import { normalizeBrandAssetPath } from "@/lib/branding/db/asset-manifest";
import { normalizeBrandSlug } from "@/lib/branding-portal/identity";
import {
  getBrandingViewerFromRequest,
  viewerCanAccessBrandAsync,
} from "@/lib/branding-portal/access";
import { brandExistsAsync, getCodeBrand } from "@/lib/branding/brands";

type RouteContext = {
  params: Promise<{ slug: string; path: string[] }>;
};

const CACHE_HEADERS = { "Cache-Control": "private, max-age=3600" };

export async function GET(request: NextRequest, context: RouteContext) {
  const { slug: rawSlug, path: pathParts } = await context.params;
  const slug = normalizeBrandSlug(rawSlug);
  const assetPath = normalizeBrandAssetPath(pathParts.join("/"));
  if (!slug || !assetPath) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!(await brandExistsAsync(slug))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const viewer = await getBrandingViewerFromRequest(request);
  if (!viewer || !(await viewerCanAccessBrandAsync(viewer, slug))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const asset = await getDatabaseAsset(slug, assetPath).catch(() => undefined);
  if (asset?.kind === "external") {
    return NextResponse.redirect(asset.url, 302);
  }
  if (asset?.kind === "r2") {
    return new NextResponse(asset.body, {
      status: 200,
      headers: { "Content-Type": asset.contentType, ...CACHE_HEADERS },
    });
  }
  if (asset?.kind === "bytes") {
    return new NextResponse(Buffer.from(asset.data), {
      status: 200,
      headers: { "Content-Type": asset.contentType, ...CACHE_HEADERS },
    });
  }

  // Migration bridge: a DB-backed code brand (Aetheri/Opsis) flips every
  // asset URL to this route, but un-imported assets still live in
  // public/branding/<slug>. Redirect there until import finishes and the
  // repo files are deleted; after deletion this simply 404s at the target.
  if (getCodeBrand(slug)) {
    const encodedPath = assetPath.split("/").map(encodeURIComponent).join("/");
    return NextResponse.redirect(
      new URL(`/branding/${slug}/${encodedPath}`, request.url),
      302,
    );
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
