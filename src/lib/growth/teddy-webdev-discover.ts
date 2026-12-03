import { discoverRedditFirecrawlBatch } from "@/lib/growth/reddit-firecrawl-discover";

/** Reddit searches for freelance / website / MVP dev intent (emails into Growth inbox). */
export const TEDDY_WEBDEV_DISCOVER_QUERIES = [
  "need website built OR website developer",
  "hire freelance web developer OR programmer",
  "looking for full stack developer MVP",
  "need someone to build my website",
  "recommend web developer small business",
  "hiring contractor react next.js",
] as const;

export function runTeddyWebdevDiscover(options?: {
  limitPerQuery?: number;
  queries?: string[];
}) {
  return discoverRedditFirecrawlBatch({
    queries: options?.queries?.length ? options.queries : [...TEDDY_WEBDEV_DISCOVER_QUERIES],
    limitPerQuery: options?.limitPerQuery ?? 10,
  });
}