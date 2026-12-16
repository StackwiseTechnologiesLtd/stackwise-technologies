const LOCAL_FIRECRAWL = "http://localhost:3002";

/** Local Next and scripts use the Docker stack. Production uses FIRECRAWL_API_BASE only. */
export function firecrawlApiBase(): string {
  const configured = process.env.FIRECRAWL_API_BASE?.trim().replace(/\/$/, "") ?? "";
  if (process.env.NODE_ENV !== "production") return configured || LOCAL_FIRECRAWL;
  return configured;
}

function authHeaders(): Record<string, string> {
  const key = process.env.FIRECRAWL_API_KEY?.trim();
  if (!key) return {};
  return { Authorization: `Bearer ${key}` };
}

export type FirecrawlSearchHit = {
  url: string;
  title?: string;
  description?: string;
  markdown?: string;
};

/** v2.11+ self-hosted serves GET `/` (200); older stacks used `/v0/health/readiness`. */
export async function firecrawlHealth(): Promise<boolean> {
  const base = firecrawlApiBase();
  if (!base) return false;
  const paths = ["/", "/v0/health/readiness"];
  for (const path of paths) {
    try {
      const res = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) return true;
    } catch {
      /* try next */
    }
  }
  return false;
}

function searchResultRows(json: {
  data?: Array<Record<string, unknown>> | { web?: Array<Record<string, unknown>> };
  web?: Array<Record<string, unknown>>;
}): Array<Record<string, unknown>> {
  const data = json.data;
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.web)) return data.web;
  if (Array.isArray(json.web)) return json.web;
  return [];
}

async function firecrawlPost(
  paths: string[],
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<Response> {
  const base = firecrawlApiBase();
  if (!base) {
    throw new Error(
      "FIRECRAWL_API_BASE is not set. Locally this is http://localhost:3002 after npm run integrations:firecrawl:up.",
    );
  }
  let last: Response | null = null;
  for (const path of paths) {
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok || res.status !== 404) return res;
    last = res;
  }
  return last ?? new Response(null, { status: 404 });
}

/** Web search + optional markdown scrape via self-hosted Firecrawl. */
export async function firecrawlSearch(
  query: string,
  options?: { limit?: number; scrapeMarkdown?: boolean; maxLimit?: number },
): Promise<FirecrawlSearchHit[]> {
  const cap = Math.min(30, Math.max(1, options?.maxLimit ?? 20));
  const limit = Math.min(cap, Math.max(1, options?.limit ?? 10));
  const res = await firecrawlPost(
    ["/v2/search", "/v1/search"],
    {
      query,
      limit,
      scrapeOptions: options?.scrapeMarkdown !== false ? { formats: ["markdown"] } : undefined,
    },
    120_000,
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Firecrawl search failed (${res.status}): ${text.slice(0, 400)}. Is local Firecrawl up? npm run integrations:firecrawl:up`,
    );
  }

  const json = (await res.json()) as {
    success?: boolean;
    data?: Array<Record<string, unknown>> | { web?: Array<Record<string, unknown>> };
    web?: Array<Record<string, unknown>>;
  };

  const rows = searchResultRows(json);
  const hits: FirecrawlSearchHit[] = [];

  for (const row of rows) {
    const url = String(row.url ?? row.link ?? "").trim();
    if (!url) continue;
    hits.push({
      url,
      title: row.title ? String(row.title) : undefined,
      description: row.description ? String(row.description) : undefined,
      markdown:
        typeof row.markdown === "string"
          ? row.markdown
          : typeof (row as { markdown?: string }).markdown === "string"
            ? (row as { markdown: string }).markdown
            : undefined,
    });
  }

  return hits;
}

export async function firecrawlScrapeMarkdown(url: string): Promise<string> {
  const res = await firecrawlPost(
    ["/v2/scrape", "/v1/scrape"],
    { url, formats: ["markdown"], timeout: 60000 },
    90_000,
  );
  if (!res.ok) {
    throw new Error(`Firecrawl scrape failed (${res.status}) for ${url}`);
  }
  const json = (await res.json()) as { data?: { markdown?: string }; markdown?: string };
  return json.data?.markdown ?? json.markdown ?? "";
}
