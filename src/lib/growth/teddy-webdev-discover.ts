import {
  discoverFirecrawlBatch,
  type RedditDiscoverBatchResult,
} from "@/lib/growth/reddit-firecrawl-discover";

/** Reddit searches (usually no public email — manual reply). */
export const TEDDY_WEBDEV_REDDIT_QUERIES = [
  "need website built OR website developer",
  "hire freelance web developer OR programmer",
  "looking for full stack developer MVP",
  "need someone to build my website",
  "recommend web developer small business",
  "hiring contractor react next.js",
] as const;

/** Open-web searches aimed at pages that may list contact / hiring emails. */
export const TEDDY_WEBDEV_COMPANY_QUERIES = [
  "startup looking for freelance web developer",
  "small business need custom website developer",
  "hiring contract react developer startup",
  "need MVP built freelance full stack",
  "looking for web developer agency small business",
] as const;

/** @deprecated alias */
export const TEDDY_WEBDEV_DISCOVER_QUERIES = TEDDY_WEBDEV_REDDIT_QUERIES;

function mergeBatch(a: RedditDiscoverBatchResult, b: RedditDiscoverBatchResult): RedditDiscoverBatchResult {
  return {
    runs: [...a.runs, ...b.runs],
    totals: {
      pagesScanned: a.totals.pagesScanned + b.totals.pagesScanned,
      emailsFound: a.totals.emailsFound + b.totals.emailsFound,
      leadsCreated: a.totals.leadsCreated + b.totals.leadsCreated,
      leadsSkipped: a.totals.leadsSkipped + b.totals.leadsSkipped,
      errors: a.totals.errors + b.totals.errors,
    },
  };
}

export type TeddyWebdevDiscoverOptions = {
  limitPerQuery?: number;
  queries?: string[];
  /** true = company web search (emails). false = reddit only. */
  mode?: "company" | "reddit" | "both";
};

export async function runTeddyWebdevDiscover(
  options?: TeddyWebdevDiscoverOptions,
): Promise<RedditDiscoverBatchResult> {
  const limit = options?.limitPerQuery ?? 10;
  const custom = options?.queries?.length ? options.queries : undefined;

  if (custom) {
    const redditOnly = /\bsite:reddit\b/i.test(custom[0] ?? "");
    return discoverFirecrawlBatch({
      queries: custom,
      limitPerQuery: limit,
      redditOnly,
    });
  }

  const mode =
    options?.mode ??
    (process.env.GROWTH_TEDDY_DISCOVER_MODE as TeddyWebdevDiscoverOptions["mode"]) ??
    "company";

  const includeCompany = mode === "company" || mode === "both";
  const includeReddit =
    mode === "reddit" ||
    mode === "both" ||
    (mode === "company" && process.env.GROWTH_TEDDY_REDDIT === "1");

  let result: RedditDiscoverBatchResult = {
    runs: [],
    totals: {
      pagesScanned: 0,
      emailsFound: 0,
      leadsCreated: 0,
      leadsSkipped: 0,
      errors: 0,
    },
  };

  if (includeCompany) {
    result = mergeBatch(
      result,
      await discoverFirecrawlBatch({
        queries: [...TEDDY_WEBDEV_COMPANY_QUERIES],
        limitPerQuery: limit,
        redditOnly: false,
      }),
    );
  }

  if (includeReddit) {
    result = mergeBatch(
      result,
      await discoverFirecrawlBatch({
        queries: [...TEDDY_WEBDEV_REDDIT_QUERIES],
        limitPerQuery: limit,
        redditOnly: true,
      }),
    );
  }

  return result;
}