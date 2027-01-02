import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getCodeBrand } from "@/lib/branding/brands";
import {
  ensureDatabaseBrandFromAdmin,
  loadAdminBrand,
} from "@/lib/branding/db/admin-brand";
import {
  collectBrandAssetSlots,
  contentTypeForBrandAssetPath,
} from "@/lib/branding/db/asset-manifest";
import {
  getDatabaseBrand,
  listDatabaseAssets,
  putDatabaseAsset,
} from "@/lib/branding/db/repository";
import { normalizeBrandSlug } from "@/lib/branding-portal/identity";

type RouteContext = { params: Promise<{ slug: string }> };

/** Same cap as picker uploads; the largest repo asset is the 20MB Aetheri PNG. */
const MAX_IMPORT_BYTES = 25 * 1024 * 1024;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

type AssetsEnv = {
  ASSETS?: { fetch: (request: Request) => Promise<Response> };
};

/**
 * Fetch a repo asset from the deployed static files. The ASSETS binding
 * bypasses portal-auth middleware; the origin fallback (local dev) forwards
 * the admin cookie so middleware lets the request through.
 */
async function fetchRepoAsset(
  request: Request,
  slug: string,
  assetPath: string,
): Promise<Response | null> {
  const encodedPath = assetPath.split("/").map(encodeURIComponent).join("/");
  const pathname = `/branding/${slug}/${encodedPath}`;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const assets = (env as AssetsEnv).ASSETS;
    if (assets) {
      const response = await assets.fetch(
        new Request(new URL(pathname, request.url)),
      );
      if (response.ok) return response;
    }
  } catch {
    /* fall through to origin fetch */
  }
  const cookie = request.headers.get("cookie");
  const response = await fetch(new URL(pathname, request.url), {
    redirect: "manual",
    headers: cookie ? { cookie } : undefined,
  }).catch(() => null);
  return response?.ok ? response : null;
}

/**
 * Copy config-referenced repo assets into R2/DB in batches, skipping paths
 * already stored. The editor loops with `skipPaths` (paths already attempted)
 * until `remaining` is 0, so permanently-missing repo files (e.g. Opsis
 * profile PNGs) are reported once instead of blocking later batches.
 * Once every slot reports imported/skipped, public/branding/<slug> can be
 * deleted from the repo.
 */
export async function POST(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = normalizeBrandSlug((await context.params).slug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }
  if (!getCodeBrand(slug)) {
    return NextResponse.json(
      { error: "Brand has no repo assets to import" },
      { status: 400 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    limit?: unknown;
    skipPaths?: unknown;
  };
  const limit =
    typeof body.limit === "number" && Number.isFinite(body.limit)
      ? Math.min(MAX_LIMIT, Math.max(1, Math.floor(body.limit)))
      : DEFAULT_LIMIT;
  const skipPaths = new Set(
    Array.isArray(body.skipPaths)
      ? body.skipPaths.filter((path): path is string => typeof path === "string")
      : [],
  );

  const record = await loadAdminBrand(slug);
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!(await getDatabaseBrand(slug, true))) {
    await ensureDatabaseBrandFromAdmin(slug, record.brand, record.published);
  }

  const stored = new Set(
    (await listDatabaseAssets(slug)).map((asset) => asset.path),
  );
  const configSlots = collectBrandAssetSlots(record.brand).filter(
    (slot) => slot.source === "config",
  );
  const candidates = configSlots.filter(
    (slot) => !stored.has(slot.path) && !skipPaths.has(slot.path),
  );
  const batch = candidates.slice(0, limit);

  const imported: string[] = [];
  const failed: { path: string; error: string }[] = [];
  for (const slot of batch) {
    try {
      const response = await fetchRepoAsset(request, slug, slot.path);
      if (!response) throw new Error("not found in repo assets");
      const contentType =
        response.headers.get("content-type")?.split(";")[0]?.trim() ||
        contentTypeForBrandAssetPath(slot.path);
      if (contentType === "text/html") {
        throw new Error("repo asset request returned HTML (auth redirect?)");
      }
      const buffer = new Uint8Array(await response.arrayBuffer());
      if (buffer.byteLength > MAX_IMPORT_BYTES) {
        throw new Error(
          `file is ${Math.round(buffer.byteLength / 1024 / 1024)}MB, over the 25MB import cap`,
        );
      }
      await putDatabaseAsset(slug, slot.path, buffer, contentType);
      imported.push(slot.path);
    } catch (error) {
      failed.push({
        path: slot.path,
        error: error instanceof Error ? error.message : "import failed",
      });
    }
  }

  return NextResponse.json({
    ok: true,
    imported: imported.length,
    importedPaths: imported,
    skipped: configSlots.filter((slot) => stored.has(slot.path)).length,
    failed,
    remaining: candidates.length - batch.length,
  });
}
