import {
  CONTENT_CALENDAR_LINK_TYPE,
  getContentCalendarBucket,
} from "@/lib/content-calendar/media-storage";
import { asRows, getSql, isDatabaseConfigured } from "@/lib/db/postgres";
import type { BrandGuidelines } from "../types";
import { brandAssetR2Key } from "./asset-manifest";
import { parseBrandGuidelinesConfig } from "./validate-config";

type BrandRow = {
  slug: string;
  published: boolean;
  config: BrandGuidelines;
};

type AssetRow = {
  asset_path: string;
  content_type: string;
  data: Uint8Array | Buffer | null;
  external_url: string | null;
  r2_key: string | null;
  byte_size: number;
};

export type BrandAssetRecord = {
  path: string;
  contentType: string;
  byteSize: number;
  externalUrl: string | null;
  r2Key: string | null;
  hasData: boolean;
};

export type BrandAssetContent =
  | { kind: "external"; url: string; contentType: string }
  | { kind: "r2"; body: ReadableStream; contentType: string }
  | { kind: "bytes"; data: Uint8Array; contentType: string };

/**
 * Migration 0048 adds external_url/r2_key. Until `db:migrate:prod` runs,
 * reads fall back to the legacy columns so the portal keeps serving bytea
 * (and repo fallback) instead of erroring between deploy and migrate.
 */
function isMissingAssetColumn(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /external_url|r2_key/.test(message);
}

export function brandUsesDatabaseStorage(brand: BrandGuidelines): boolean {
  return brand.storage === "database";
}

export async function listDatabaseBrands(
  includeUnpublished = false,
): Promise<BrandGuidelines[]> {
  if (!isDatabaseConfigured()) return [];
  const sql = getSql();
  const rows = asRows<BrandRow>(
    includeUnpublished
      ? await sql`SELECT slug, published, config FROM brand_guidelines ORDER BY slug`
      : await sql`SELECT slug, published, config FROM brand_guidelines WHERE published = TRUE ORDER BY slug`,
  );
  return rows.map((row) => ({
    ...parseBrandGuidelinesConfig(
      typeof row.config === "string" ? JSON.parse(row.config) : row.config,
    ),
    storage: "database" as const,
    published: row.published,
  }));
}

export async function getDatabaseBrand(
  slug: string,
  includeUnpublished = false,
): Promise<BrandGuidelines | undefined> {
  if (!isDatabaseConfigured()) return undefined;
  const sql = getSql();
  const rows = asRows<BrandRow>(
    includeUnpublished
      ? await sql`SELECT slug, published, config FROM brand_guidelines WHERE slug = ${slug} LIMIT 1`
      : await sql`SELECT slug, published, config FROM brand_guidelines WHERE slug = ${slug} AND published = TRUE LIMIT 1`,
  );
  const row = rows[0];
  if (!row) return undefined;
  return {
    ...parseBrandGuidelinesConfig(
      typeof row.config === "string" ? JSON.parse(row.config) : row.config,
    ),
    storage: "database",
    published: row.published,
  };
}

export async function brandExistsInDatabase(slug: string): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const sql = getSql();
  const rows = asRows<{ slug: string }>(
    await sql`SELECT slug FROM brand_guidelines WHERE slug = ${slug} LIMIT 1`,
  );
  return rows.length > 0;
}

export async function upsertDatabaseBrand(input: {
  slug: string;
  published: boolean;
  config: BrandGuidelines;
}): Promise<void> {
  const config = parseBrandGuidelinesConfig({
    ...input.config,
    slug: input.slug,
    storage: "database",
  });
  const sql = getSql();
  await sql`
    INSERT INTO brand_guidelines (slug, published, config, updated_at)
    VALUES (${input.slug}, ${input.published}, ${JSON.stringify(config)}::jsonb, NOW())
    ON CONFLICT (slug) DO UPDATE SET
      published = EXCLUDED.published,
      config = EXCLUDED.config,
      updated_at = NOW()
  `;
}

export async function deleteDatabaseBrand(slug: string): Promise<void> {
  const assets = await listDatabaseAssets(slug).catch(() => []);
  const sql = getSql();
  await sql`DELETE FROM brand_guidelines WHERE slug = ${slug}`;
  const r2Keys = assets.flatMap((asset) => (asset.r2Key ? [asset.r2Key] : []));
  if (r2Keys.length > 0) {
    const bucket = await getContentCalendarBucket().catch(() => null);
    if (bucket) {
      await Promise.all(
        r2Keys.map((key) => bucket.delete(key).catch(() => undefined)),
      );
    }
  }
}

async function existingR2Key(
  brandSlug: string,
  assetPath: string,
): Promise<string | null> {
  const sql = getSql();
  try {
    const rows = asRows<{ r2_key: string | null }>(
      await sql`
        SELECT r2_key FROM brand_guideline_assets
        WHERE brand_slug = ${brandSlug} AND asset_path = ${assetPath}
        LIMIT 1
      `,
    );
    return rows[0]?.r2_key ?? null;
  } catch (error) {
    if (isMissingAssetColumn(error)) return null;
    throw error;
  }
}

async function deleteR2Object(key: string | null): Promise<void> {
  if (!key) return;
  const bucket = await getContentCalendarBucket().catch(() => null);
  await bucket?.delete(key).catch(() => undefined);
}

type AssetUpsert = {
  contentType: string;
  data: Uint8Array | null;
  externalUrl: string | null;
  r2Key: string | null;
  byteSize: number;
};

async function upsertAssetRow(
  brandSlug: string,
  assetPath: string,
  asset: AssetUpsert,
): Promise<void> {
  const sql = getSql();
  try {
    await sql`
      INSERT INTO brand_guideline_assets
        (brand_slug, asset_path, content_type, data, external_url, r2_key, byte_size, updated_at)
      VALUES (
        ${brandSlug}, ${assetPath}, ${asset.contentType}, ${asset.data},
        ${asset.externalUrl}, ${asset.r2Key}, ${asset.byteSize}, NOW()
      )
      ON CONFLICT (brand_slug, asset_path) DO UPDATE SET
        content_type = EXCLUDED.content_type,
        data = EXCLUDED.data,
        external_url = EXCLUDED.external_url,
        r2_key = EXCLUDED.r2_key,
        byte_size = EXCLUDED.byte_size,
        updated_at = NOW()
    `;
  } catch (error) {
    // Pre-0048 schema only has bytea; link/R2 rows cannot be represented.
    if (!isMissingAssetColumn(error) || !asset.data) throw error;
    await sql`
      INSERT INTO brand_guideline_assets
        (brand_slug, asset_path, content_type, data, byte_size, updated_at)
      VALUES (${brandSlug}, ${assetPath}, ${asset.contentType}, ${asset.data}, ${asset.byteSize}, NOW())
      ON CONFLICT (brand_slug, asset_path) DO UPDATE SET
        content_type = EXCLUDED.content_type,
        data = EXCLUDED.data,
        byte_size = EXCLUDED.byte_size,
        updated_at = NOW()
    `;
  }
}

/**
 * Store an uploaded/imported brand asset file. R2 first (shared
 * content-calendar bucket, `branding/<slug>/...` keys); Neon bytea only
 * when no bucket is available (local dev without R2 credentials).
 */
export async function putDatabaseAsset(
  brandSlug: string,
  assetPath: string,
  data: Uint8Array,
  contentType: string,
): Promise<{ storage: "r2" | "database"; r2Key: string | null }> {
  const normalized = assetPath.replace(/^\/+/, "");
  const previousKey = await existingR2Key(brandSlug, normalized);
  const bucket = await getContentCalendarBucket();
  if (bucket) {
    const r2Key = brandAssetR2Key(brandSlug, normalized);
    await bucket.put(r2Key, data, { httpMetadata: { contentType } });
    try {
      await upsertAssetRow(brandSlug, normalized, {
        contentType,
        data: null,
        externalUrl: null,
        r2Key,
        byteSize: data.byteLength,
      });
    } catch (error) {
      if (!isMissingAssetColumn(error)) throw error;
      // Migration 0048 not applied yet: keep the old bytea behaviour
      // instead of orphaning the R2 object with no DB row pointing at it.
      await upsertAssetRow(brandSlug, normalized, {
        contentType,
        data,
        externalUrl: null,
        r2Key: null,
        byteSize: data.byteLength,
      });
      await deleteR2Object(r2Key);
      return { storage: "database", r2Key: null };
    }
    if (previousKey && previousKey !== r2Key) await deleteR2Object(previousKey);
    return { storage: "r2", r2Key };
  }
  await upsertAssetRow(brandSlug, normalized, {
    contentType,
    data,
    externalUrl: null,
    r2Key: null,
    byteSize: data.byteLength,
  });
  await deleteR2Object(previousKey);
  return { storage: "database", r2Key: null };
}

/** Point a brand asset slot at an external https URL instead of a stored file. */
export async function putDatabaseAssetLink(
  brandSlug: string,
  assetPath: string,
  externalUrl: string,
): Promise<void> {
  const normalized = assetPath.replace(/^\/+/, "");
  const previousKey = await existingR2Key(brandSlug, normalized);
  try {
    await upsertAssetRow(brandSlug, normalized, {
      contentType: CONTENT_CALENDAR_LINK_TYPE,
    data: null,
      externalUrl,
      r2Key: null,
      byteSize: 0,
    });
  } catch (error) {
    if (isMissingAssetColumn(error)) {
      throw new Error("Run db:migrate (0048) before linking brand assets");
    }
    throw error;
  }
  await deleteR2Object(previousKey);
}

export async function deleteDatabaseAsset(
  brandSlug: string,
  assetPath: string,
): Promise<boolean> {
  const normalized = assetPath.replace(/^\/+/, "");
  const previousKey = await existingR2Key(brandSlug, normalized);
  const sql = getSql();
  const rows = asRows<{ asset_path: string }>(
    await sql`
      DELETE FROM brand_guideline_assets
      WHERE brand_slug = ${brandSlug} AND asset_path = ${normalized}
      RETURNING asset_path
    `,
  );
  if (rows.length === 0) return false;
  await deleteR2Object(previousKey);
  return true;
}

export async function getDatabaseAsset(
  brandSlug: string,
  assetPath: string,
): Promise<BrandAssetContent | undefined> {
  const normalized = assetPath.replace(/^\/+/, "");
  const sql = getSql();
  let row: AssetRow | undefined;
  try {
    const rows = asRows<AssetRow>(
      await sql`
        SELECT asset_path, content_type, data, external_url, r2_key, byte_size
        FROM brand_guideline_assets
        WHERE brand_slug = ${brandSlug} AND asset_path = ${normalized}
        LIMIT 1
      `,
    );
    row = rows[0];
  } catch (error) {
    if (!isMissingAssetColumn(error)) throw error;
    const rows = asRows<Omit<AssetRow, "external_url" | "r2_key">>(
      await sql`
        SELECT asset_path, content_type, data, byte_size
        FROM brand_guideline_assets
        WHERE brand_slug = ${brandSlug} AND asset_path = ${normalized}
        LIMIT 1
      `,
    );
    row = rows[0] ? { ...rows[0], external_url: null, r2_key: null } : undefined;
  }
  if (!row) return undefined;
  if (row.external_url) {
    return { kind: "external", url: row.external_url, contentType: row.content_type };
  }
  if (row.r2_key) {
    const bucket = await getContentCalendarBucket().catch(() => null);
    const object = bucket ? await bucket.get(row.r2_key).catch(() => null) : null;
    if (object?.body) {
      return {
        kind: "r2",
        body: object.body,
        contentType: object.httpMetadata?.contentType ?? row.content_type,
      };
    }
    // R2 object missing/unavailable: fall through to bytea, else caller
    // applies the repo fallback.
  }
  if (row.data) {
    const bytes =
      row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data);
    return { kind: "bytes", data: bytes, contentType: row.content_type };
  }
  return undefined;
}

export async function listDatabaseAssets(
  brandSlug: string,
): Promise<BrandAssetRecord[]> {
  const sql = getSql();
  type MetaRow = Omit<AssetRow, "data"> & { has_data: boolean };
  let rows: MetaRow[];
  try {
    rows = asRows<MetaRow>(
      await sql`
        SELECT asset_path, content_type, external_url, r2_key, byte_size,
               (data IS NOT NULL) AS has_data
        FROM brand_guideline_assets
        WHERE brand_slug = ${brandSlug}
        ORDER BY asset_path
      `,
    );
  } catch (error) {
    if (!isMissingAssetColumn(error)) throw error;
    const legacy = asRows<Omit<MetaRow, "external_url" | "r2_key">>(
      await sql`
        SELECT asset_path, content_type, byte_size, (data IS NOT NULL) AS has_data
        FROM brand_guideline_assets
        WHERE brand_slug = ${brandSlug}
        ORDER BY asset_path
      `,
    );
    rows = legacy.map((row) => ({ ...row, external_url: null, r2_key: null }));
  }
  return rows.map((row) => ({
    path: row.asset_path,
    contentType: row.content_type,
    byteSize: row.byte_size,
    externalUrl: row.external_url,
    r2Key: row.r2_key,
    hasData: row.has_data,
  }));
}

export async function listDatabaseAssetPaths(brandSlug: string): Promise<string[]> {
  const assets = await listDatabaseAssets(brandSlug);
  return assets.map((asset) => asset.path);
}
