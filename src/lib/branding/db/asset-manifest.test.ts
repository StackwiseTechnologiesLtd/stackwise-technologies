import { describe, expect, it } from "vitest";
import { getBrand } from "../brands";
import {
  brandAssetR2Key,
  collectBrandAssetSlots,
  contentTypeForBrandAssetPath,
  normalizeBrandAssetPath,
  parseExternalBrandAssetUrl,
} from "./asset-manifest";

describe("collectBrandAssetSlots", () => {
  it.each(["opsis", "aetheri"])(
    "collects deduped config + standard slots for %s",
    (slug) => {
      const brand = getBrand(slug);
      expect(brand).toBeDefined();
      const slots = collectBrandAssetSlots(brand!);
      const paths = slots.map((slot) => slot.path);
      expect(new Set(paths).size).toBe(paths.length);
      expect(paths).toContain("brand-fonts.css");
      expect(paths).toContain(`${slug}-introduction.avif`);
      expect(paths).toContain(`${slug}-introduction-800.avif`);
      expect(paths).toContain(`${slug}-introduction-1600.avif`);
      expect(paths).toContain(`exports/applications/${slug}-introduction.png`);
      expect(paths).toContain(`exports/applications/${slug}-introduction.avif`);
      expect(paths).toContain(brand!.typography.typeSystem.fontDownloadPath);
      expect(paths).toContain(brand!.marks.colorVersions.blackLogotype);
      // Standard slots are present but do not shadow config paths.
      expect(paths).toContain("preview-fonts/display.ttf");
      const displayFont = slots.find((slot) => slot.path === "preview-fonts/display.ttf");
      expect(displayFont?.source).toBe("standard");
      const stylesheet = slots.find((slot) => slot.path === "brand-fonts.css");
      expect(stylesheet?.source).toBe("config");
    },
  );

  it("includes export paths and preview webp variants for opsis", () => {
    const slots = collectBrandAssetSlots(getBrand("opsis")!);
    const paths = slots.map((slot) => slot.path);
    expect(paths).toContain("exports/applications/opsis-tram.png");
    expect(paths).toContain("previews/d63bb013657ed89ccfb2-400.webp");
    expect(paths).toContain("previews/d63bb013657ed89ccfb2-800.webp");
    expect(paths).toContain("previews/d63bb013657ed89ccfb2-1600.webp");
    expect(paths).toContain("exports/profile-pictures/opsis-pfp-on-green.svg");
    expect(paths).toContain("exports/profile-pictures/opsis-pfp-on-green.png");
    expect(paths).toContain("preview-fonts/Exposure-0.ttf");
  });

  it("includes aetheri export and font paths", () => {
    const slots = collectBrandAssetSlots(getBrand("aetheri")!);
    const paths = slots.map((slot) => slot.path);
    expect(paths).toContain("exports/applications/aetheri-environment.png");
    expect(paths).toContain("exports/isotype/aetheri-isotype-color.svg");
    expect(paths).toContain("preview-fonts/Jomhuria-Regular.ttf");
    expect(paths).toContain("preview-fonts/Inter-Regular.ttf");
  });
});

describe("brand asset helpers", () => {
  it("builds R2 keys under branding/<slug>/", () => {
    expect(brandAssetR2Key("opsis", "exports/logotype/opsis-logotype-black.svg")).toBe(
      "branding/opsis/exports/logotype/opsis-logotype-black.svg",
    );
    expect(brandAssetR2Key("opsis", "/brand-fonts.css")).toBe(
      "branding/opsis/brand-fonts.css",
    );
  });

  it("rejects unsafe asset paths", () => {
    expect(normalizeBrandAssetPath("exports/a.svg")).toBe("exports/a.svg");
    expect(normalizeBrandAssetPath("/exports/a.svg")).toBe("exports/a.svg");
    expect(normalizeBrandAssetPath("../secret")).toBeNull();
    expect(normalizeBrandAssetPath("exports/../secret")).toBeNull();
    expect(normalizeBrandAssetPath("exports//a.svg")).toBeNull();
    expect(normalizeBrandAssetPath("exports\\a.svg")).toBeNull();
    expect(normalizeBrandAssetPath("")).toBeNull();
    expect(normalizeBrandAssetPath(null)).toBeNull();
  });

  it("accepts only https external links", () => {
    expect(parseExternalBrandAssetUrl("https://cdn.example.com/logo.svg")).toBe(
      "https://cdn.example.com/logo.svg",
    );
    expect(parseExternalBrandAssetUrl("http://cdn.example.com/logo.svg")).toBeNull();
    expect(parseExternalBrandAssetUrl("javascript:alert(1)")).toBeNull();
    expect(parseExternalBrandAssetUrl("https://user:pass@cdn.example.com/x")).toBeNull();
    expect(parseExternalBrandAssetUrl("not a url")).toBeNull();
  });

  it("maps content types by extension", () => {
    expect(contentTypeForBrandAssetPath("brand-fonts.css")).toBe("text/css");
    expect(contentTypeForBrandAssetPath("preview-fonts/Exposure-0.ttf")).toBe("font/ttf");
    expect(contentTypeForBrandAssetPath("exports/app-icons/ico/favicon.ico")).toBe(
      "image/x-icon",
    );
    expect(contentTypeForBrandAssetPath("unknown.bin")).toBe("application/octet-stream");
  });
});
