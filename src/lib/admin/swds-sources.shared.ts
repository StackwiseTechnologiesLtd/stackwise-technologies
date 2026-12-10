const IMPORT_ROOT = "@/components/swds";

export function formatSwdsPasteSource(source: string): string {
  return source.replace(/from ["']\.\/([^"']+)["']/g, 'from "@/components/swds/$1"');
}

export function swdsExportName(slug: string): string {
  return slug
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

export function swdsImportHint(slug: string): string {
  return `import { ${swdsExportName(slug)} } from "${IMPORT_ROOT}/${slug}";`;
}