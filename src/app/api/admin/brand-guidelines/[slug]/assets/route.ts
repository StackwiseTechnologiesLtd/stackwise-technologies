import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { ensureDatabaseBrandFromAdmin, loadAdminBrand } from "@/lib/branding/db/admin-brand";
import {
  contentTypeForBrandAssetPath,
  normalizeBrandAssetPath,
  parseExternalBrandAssetUrl,
} from "@/lib/branding/db/asset-manifest";
import {
  deleteDatabaseAsset,
  getDatabaseBrand,
  putDatabaseAsset,
  putDatabaseAssetLink,
} from "@/lib/branding/db/repository";
import { normalizeBrandSlug } from "@/lib/branding-portal/identity";

type RouteContext = { params: Promise<{ slug: string }> };

/** Matches the content-calendar file picker cap; covers the 20MB Aetheri PNG. */
const MAX_BYTES = 25 * 1024 * 1024;

async function resolveSlug(context: RouteContext): Promise<string | null> {
  return normalizeBrandSlug((await context.params).slug);
}

/** Uploads/links import a code brand into the DB so the portal serves DB assets. */
async function ensureBrand(slug: string): Promise<boolean> {
  if (await getDatabaseBrand(slug, true)) return true;
  const record = await loadAdminBrand(slug);
  if (!record) return false;
  await ensureDatabaseBrandFromAdmin(slug, record.brand, record.published);
  return true;
}

export async function POST(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = await resolveSlug(context);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const form = await request.formData();
  const assetPath = normalizeBrandAssetPath(form.get("assetPath"));
  if (!assetPath) {
    return NextResponse.json({ error: "Valid assetPath required" }, { status: 400 });
  }
  const file = form.get("file");
  const link = form.get("url") ?? form.get("link");
  const hasFile = file instanceof File && file.size > 0;
  const hasLink = typeof link === "string" && link.trim().length > 0;
  if (hasFile === hasLink) {
    return NextResponse.json(
      { error: "Provide exactly one of file or url" },
      { status: 400 },
    );
  }

  if (!(await ensureBrand(slug))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (hasLink) {
    const externalUrl = parseExternalBrandAssetUrl(link);
    if (!externalUrl) {
      return NextResponse.json(
        { error: "Link must be an https URL" },
        { status: 400 },
      );
    }
    await putDatabaseAssetLink(slug, assetPath, externalUrl);
    return NextResponse.json({ ok: true, assetPath, storage: "link", externalUrl });
  }

  const upload = file as File;
  if (upload.size > MAX_BYTES) {
    return NextResponse.json({ error: "File too large (max 25MB)" }, { status: 400 });
  }
  const buffer = new Uint8Array(await upload.arrayBuffer());
  const contentType =
    upload.type && upload.type !== "application/octet-stream"
      ? upload.type
      : contentTypeForBrandAssetPath(assetPath);
  const { storage } = await putDatabaseAsset(slug, assetPath, buffer, contentType);

  return NextResponse.json({
    ok: true,
    assetPath,
    storage,
    byteSize: buffer.byteLength,
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const slug = await resolveSlug(context);
  if (!slug) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const assetPath = normalizeBrandAssetPath(
    new URL(request.url).searchParams.get("assetPath"),
  );
  if (!assetPath) {
    return NextResponse.json({ error: "Valid assetPath required" }, { status: 400 });
  }

  const deleted = await deleteDatabaseAsset(slug, assetPath);
  if (!deleted) {
    return NextResponse.json({ error: "Asset not stored" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, assetPath });
}
