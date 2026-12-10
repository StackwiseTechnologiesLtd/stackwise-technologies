const IMPORT_ROOT = "@/components/swds";

const LOCAL_IMPORT_RE = /from ["']\.\/([^"']+)["']/g;

export function formatSwdsPasteSource(source: string): string {
  return source.replace(LOCAL_IMPORT_RE, 'from "@/components/swds/$1"');
}

/** Copy-paste bundle: entry file plus transitive `./` deps (dependencies first). */
export function bundleSwdsPasteSource(entrySlug: string, sources: Record<string, string>): string {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const visit = (slug: string) => {
    if (seen.has(slug)) return;
    seen.add(slug);
    const raw = sources[slug];
    if (!raw) return;
    const deps = [...raw.matchAll(LOCAL_IMPORT_RE)].map((m) => m[1]!);
    for (const dep of deps) visit(dep);
    ordered.push(slug);
  };

  visit(entrySlug);
  if (ordered.length === 0) return "";

  return ordered
    .map((slug) => {
      const body = formatSwdsPasteSource(sources[slug] ?? "");
      return `// --- ${slug} ---\n${body}`;
    })
    .join("\n\n");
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