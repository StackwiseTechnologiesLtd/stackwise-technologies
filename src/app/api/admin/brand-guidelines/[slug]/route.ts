import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  deleteDatabaseBrand,
  getDatabaseBrand,
  listDatabaseAssets,
} from "@/lib/branding/db/repository";
import { getCodeBrand } from "@/lib/branding/brands";
import {
  ensureDatabaseBrandFromAdmin,
  loadAdminBrand,
} from "@/lib/branding/db/admin-brand";
import { parseBrandGuidelinesConfig } from "@/lib/branding/db/validate-config";
import { collectBrandAssetSlots } from "@/lib/branding/db/asset-manifest";
import { normalizeBrandSlug } from "@/lib/branding-portal/identity";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = normalizeBrandSlug((await context.params).slug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const record = await loadAdminBrand(slug);
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const stored =
    record.storage === "database" ? await listDatabaseAssets(slug) : [];
  const storedByPath = new Map(stored.map((asset) => [asset.path, asset]));
  const hasRepoAssets = Boolean(getCodeBrand(slug));
  const assetSlots = collectBrandAssetSlots(record.brand).map((slot) => {
    const asset = storedByPath.get(slot.path);
    // Config-referenced paths of a code brand still resolve from the repo
    // (serving-route fallback) until they are uploaded/linked/imported.
    const status = asset?.externalUrl
      ? "linked"
      : asset
        ? "database"
        : hasRepoAssets && slot.source === "config"
          ? "repo"
          : "missing";
    return {
      ...slot,
      status,
      uploaded: status === "database" || status === "linked",
      repoAssets: status === "repo",
      externalUrl: asset?.externalUrl ?? null,
      byteSize: asset?.byteSize ?? null,
      contentType: asset?.contentType ?? null,
      assetStorage: asset?.externalUrl
        ? "link"
        : asset?.r2Key
          ? "r2"
          : asset
            ? "database"
            : null,
    };
  });

  return NextResponse.json({
    brand: record.brand,
    storage: record.storage,
    published: record.published,
    assetSlots,
    uploaded: stored.map((asset) => asset.path),
    repoImportAvailable: assetSlots.some((slot) => slot.status === "repo"),
  });
}

export async function PUT(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = normalizeBrandSlug((await context.params).slug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const record = await loadAdminBrand(slug);
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = (await request.json()) as {
    published?: unknown;
    config?: unknown;
  };

  let config = record.brand;
  if (body.config !== undefined) {
    config = parseBrandGuidelinesConfig(body.config);
    if (config.slug !== slug) {
      return NextResponse.json({ error: "Slug mismatch in config" }, { status: 400 });
    }
  }

  const existingDb = await getDatabaseBrand(slug, true);
  const published =
    typeof body.published === "boolean"
      ? body.published
      : existingDb
        ? (existingDb.published ?? false)
        : record.storage === "code"
          ? true
          : false;

  const brand = await ensureDatabaseBrandFromAdmin(slug, config, published);

  return NextResponse.json({
    brand,
    storage: "database" as const,
    importedFromRepo: record.storage === "code" && !existingDb,
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = normalizeBrandSlug((await context.params).slug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const existing = await getDatabaseBrand(slug, true);
  if (!existing) {
    return NextResponse.json(
      { error: "Only database-backed brands can be deleted here" },
      { status: 400 },
    );
  }

  await deleteDatabaseBrand(slug);
  return NextResponse.json({ ok: true });
}
