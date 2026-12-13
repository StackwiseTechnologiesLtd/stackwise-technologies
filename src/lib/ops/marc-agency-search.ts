import { searchAgencyEntities } from "@/lib/admin/agency-search";

export function parseAgencySearchQuery(text: string): string | null {
  const patterns = [
    /\bsearch(?:\s+the)?\s+(?:agency|crm|admin|workspace)\s+for\s+(.+)/i,
    /\blook\s+up\s+(.+?)\s+in\s+(?:crm|admin|agency)\b/i,
    /\bfind\s+(.+?)\s+in\s+(?:crm|admin|agency)\b/i,
  ];
  for (const re of patterns) {
    const match = text.match(re);
    if (match?.[1]) {
      const q = match[1].trim().replace(/[?.!]+$/, "");
      if (q.length >= 2) return q;
    }
  }
  return null;
}

export async function formatMarcAgencySearch(query: string): Promise<string> {
  const hits = await searchAgencyEntities(query);
  if (hits.length === 0) {
    return `No agency matches for “${query}”. Try /admin/search?q=${encodeURIComponent(query)}`;
  }
  const lines = [`*Search* — “${query}” (${hits.length} hit${hits.length === 1 ? "" : "s"})`];
  for (const hit of hits.slice(0, 8)) {
    lines.push(`• ${hit.title} — ${hit.subtitle} · ${hit.href}`);
  }
  if (hits.length > 8) {
    lines.push(`…and ${hits.length - 8} more in /admin/search`);
  }
  return lines.join("\n");
}