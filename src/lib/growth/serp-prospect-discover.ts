import type { FirecrawlSearchHit } from "@/lib/integrations/firecrawl-client";
import { firecrawlScrapeMarkdown, firecrawlSearch } from "@/lib/integrations/firecrawl-client";
import {
  getIcpConfig,
  ingestSignal,
  leadEmailExists,
} from "@/lib/growth/repository";
import {
  extractPlausibleEmails,
  validateRecipientEmail,
} from "@/lib/growth/recipient-email";
import { scoreLead } from "@/lib/growth/scoring";
import type { LeadSource } from "@/lib/growth/types";
import {
  serpProspectFollowUpQueries,
  serpProspectQueries,
  serpProspectRegions,
  type SerpProspectRegion,
} from "@/lib/growth/serp-prospect-queries";
import {
  judgeSerpProspectFit,
  type SerpProspectReviewRow,
} from "@/lib/growth/serp-prospect-review";
import { assessWebsiteWeakness } from "@/lib/growth/website-weakness";
import { isBlockedDiscoveryUrl } from "@/lib/growth/firecrawl-leads";

export type SerpProspectRunSummary = {
  region: SerpProspectRegion;
  query: string;
  hitsFetched: number;
  hitsAfterSlice: number;
  weakPassed: number;
  pagesScanned: number;
  emailsFound: number;
  leadsCreated: number;
  leadsSkipped: number;
  errors: string[];
};

export type SerpProspectBatchResult = {
  runs: SerpProspectRunSummary[];
  totals: Omit<SerpProspectRunSummary, "region" | "query"> & { queries: number };
  reviewRows: SerpProspectReviewRow[];
};

function extractEmails(text: string): string[] {
  return extractPlausibleEmails(text);
}

function personName(title: string | undefined, email: string): string {
  const fromEmail = email.split("@")[0] ?? "there";
  const parts = fromEmail.split(/[._-]+/).filter(Boolean);
  const fallback =
    parts.length === 0
      ? "there"
      : parts
          .slice(0, 2)
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(" ");
  const headline = title?.trim() ?? "";
  const words = headline.split(/\s+/).filter(Boolean);
  if (!headline || words.length > 8 || headline.includes(":")) return fallback;
  return headline.slice(0, 120);
}

function companyFromUrl(url: string): string | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const segment = host.split(".")[0];
    if (!segment || segment.length < 2) return null;
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  } catch {
    return null;
  }
}

function contactPageUrl(pageUrl: string): string | null {
  try {
    const page = new URL(pageUrl);
    if (/contact|get-in-touch|enquir/i.test(page.pathname)) return null;
    return new URL("/contact", page.origin).href;
  } catch {
    return null;
  }
}

async function pageTextForHit(hit: FirecrawlSearchHit): Promise<{ text: string; errors: string[] }> {
  const errors: string[] = [];
  let text = [hit.title, hit.description, hit.markdown].filter(Boolean).join("\n\n");
  if (!text.trim() && hit.url) {
    try {
      text = await firecrawlScrapeMarkdown(hit.url);
    } catch (error) {
      errors.push(`${hit.url}: ${error instanceof Error ? error.message : "scrape failed"}`);
    }
  }
  let emails = extractEmails(text);
  if (emails.length === 0 && hit.url) {
    const contactUrl = contactPageUrl(hit.url);
    if (contactUrl) {
      try {
        const contactText = await firecrawlScrapeMarkdown(contactUrl);
        if (contactText.trim()) {
          emails = extractEmails(contactText);
          text = `${contactText}\n\n${text}`.slice(0, 8000);
        }
      } catch (error) {
        errors.push(
          `${contactUrl}: ${error instanceof Error ? error.message : "contact scrape failed"}`,
        );
      }
    }
  }
  return { text, errors };
}

async function ingestHitEmails(
  hit: FirecrawlSearchHit,
  text: string,
  ctx: {
    query: string;
    region: SerpProspectRegion;
    serpRank: number;
    weakScore: number;
    weakSignals: string[];
    seenEmails: Set<string>;
    dryRun: boolean;
  },
): Promise<{ emailsFound: number; leadsCreated: number; leadsSkipped: number; errors: string[] }> {
  const errors: string[] = [];
  let emails = extractEmails(text);
  const genericInbox = /^(info|hello|contact|enquiries|enquiry|inquiry|office|admin)$/i;
  emails = emails.filter((email) => !/qatest/i.test(email.split("@")[0] ?? ""));
  if (emails.length > 3) {
    emails = emails.filter((email) => genericInbox.test(email.split("@")[0] ?? "")).slice(0, 1);
  }

  let leadsCreated = 0;
  let leadsSkipped = 0;
  const config = await getIcpConfig();

  for (const email of emails) {
    const deliverable = await validateRecipientEmail(email);
    if (!deliverable.ok) {
      leadsSkipped += 1;
      continue;
    }
    if (ctx.seenEmails.has(email) || (await leadEmailExists(email))) {
      leadsSkipped += 1;
      continue;
    }
    ctx.seenEmails.add(email);

    if (ctx.dryRun) {
      leadsCreated += 1;
      continue;
    }

    const authorName = personName(hit.title, email);
    const companyName = companyFromUrl(hit.url);
    const friction = `Site friction (${ctx.region}): ${ctx.weakSignals.slice(0, 4).join(", ") || "weak_signals"}`;
    const bodyText =
      `${friction}\nSERP rank ~${ctx.serpRank + 1} for “${ctx.query}”.\n\n${text}`.slice(0, 8000);

    const scored = scoreLead({
      roleTitle: null,
      companyName,
      bodyText,
      config,
    });

    const leadSource: LeadSource = "serp_prospect";

    try {
      await ingestSignal({
        platform: "linkedin",
        leadSource,
        sourceUrl: hit.url,
        authorName,
        authorProfileUrl: hit.url,
        companyName: companyName ?? undefined,
        bodyText,
        contextSummary: `serp prospect · ${ctx.region} · ${ctx.query}`,
        email,
        rawPayload: {
          serpProspect: true,
          region: ctx.region,
          query: ctx.query,
          serpRank: ctx.serpRank,
          weakScore: ctx.weakScore,
          weakSignals: ctx.weakSignals,
          compositeScore: scored.compositeScore,
        },
      });
      leadsCreated += 1;
    } catch (error) {
      leadsSkipped += 1;
      errors.push(`${email}: ${error instanceof Error ? error.message : "ingest failed"}`);
    }
  }

  return { emailsFound: emails.length, leadsCreated, leadsSkipped, errors };
}

async function ingestReviewLead(
  hit: FirecrawlSearchHit,
  text: string,
  ctx: {
    query: string;
    region: SerpProspectRegion;
    serpRank: number;
    weakScore: number;
    weakSignals: string[];
    email: string | null;
    verdict: string;
    dryRun: boolean;
  },
): Promise<boolean> {
  if (ctx.dryRun) return true;
  const config = await getIcpConfig();
  const companyName = companyFromUrl(hit.url);
  const authorName =
    hit.title?.trim().slice(0, 120) || companyName || "Local business";
  const friction = `SERP review (${ctx.region}): ${ctx.verdict}`;
  const bodyText = `${friction}\nWeak score ${ctx.weakScore}. Rank ~${ctx.serpRank + 1} for “${ctx.query}”.\n\n${text}`.slice(
    0,
    8000,
  );
  const scored = scoreLead({
    roleTitle: null,
    companyName,
    bodyText,
    config,
  });
  try {
    await ingestSignal({
      platform: "linkedin",
      leadSource: "serp_prospect",
      sourceUrl: hit.url,
      authorName,
      authorProfileUrl: hit.url,
      companyName: companyName ?? undefined,
      bodyText,
      contextSummary: `serp review · ${ctx.region} · ${ctx.query}`,
      email: ctx.email ?? undefined,
      rawPayload: {
        serpProspect: true,
        review: true,
        region: ctx.region,
        query: ctx.query,
        serpRank: ctx.serpRank,
        weakScore: ctx.weakScore,
        weakSignals: ctx.weakSignals,
        verdict: ctx.verdict,
        compositeScore: scored.compositeScore,
        noEmail: !ctx.email,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function discoverSerpProspectsForQuery(options: {
  region: SerpProspectRegion;
  query: string;
  fetchLimit?: number;
  skipTop?: number;
  take?: number;
  minWeakScore?: number;
  dryRun?: boolean;
  seenEmails?: Set<string>;
  reviewMode?: boolean;
  reviewRows?: SerpProspectReviewRow[];
  ingestReviewInbox?: boolean;
}): Promise<SerpProspectRunSummary> {
  const fetchLimit = Math.min(30, Math.max(5, options.fetchLimit ?? 24));
  const skipTop = Math.max(0, options.skipTop ?? 10);
  const take = Math.min(15, Math.max(1, options.take ?? 8));
  const minWeak = Math.max(0, options.minWeakScore ?? 36);
  const dryRun = options.dryRun === true;
  const seenEmails = options.seenEmails ?? new Set<string>();

  const summary: SerpProspectRunSummary = {
    region: options.region,
    query: options.query,
    hitsFetched: 0,
    hitsAfterSlice: 0,
    weakPassed: 0,
    pagesScanned: 0,
    emailsFound: 0,
    leadsCreated: 0,
    leadsSkipped: 0,
    errors: [],
  };

  const hits = await firecrawlSearch(options.query, {
    limit: fetchLimit,
    maxLimit: 30,
    scrapeMarkdown: false,
  });
  summary.hitsFetched = hits.length;

  const effectiveSkip =
    hits.length <= skipTop ? Math.max(0, Math.floor(hits.length / 3)) : skipTop;
  const slice = hits.slice(effectiveSkip, effectiveSkip + take);
  summary.hitsAfterSlice = slice.length;

  for (let serpRank = 0; serpRank < slice.length; serpRank += 1) {
    const hit = slice[serpRank]!;
    if (!hit.url || isBlockedDiscoveryUrl(hit.url)) {
      summary.leadsSkipped += 1;
      continue;
    }

    const { text, errors: textErrors } = await pageTextForHit(hit);
    summary.errors.push(...textErrors);

    const weakness = assessWebsiteWeakness({
      url: hit.url,
      title: hit.title,
      description: hit.description,
      markdown: text,
    });

    const rank = effectiveSkip + serpRank;
    const emails = extractEmails(text);
    const phoneOnly =
      emails.length === 0 && /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(text);
    const { verdict, reason } = judgeSerpProspectFit({
      url: hit.url,
      title: hit.title,
      weakScore: weakness.score,
      emails,
      textSample: text,
    });

    if (options.reviewMode && options.reviewRows) {
      options.reviewRows.push({
        region: options.region,
        query: options.query,
        serpRank: rank,
        url: hit.url,
        title: hit.title?.trim() ?? "",
        company: companyFromUrl(hit.url) ?? "",
        weakScore: weakness.score,
        weakSignals: weakness.signals.join("; "),
        emails: emails.join("; "),
        phoneOnly,
        verdict,
        verdictReason: reason,
      });
    }

    const weakEnough = weakness.score >= minWeak;
    if (weakEnough) summary.weakPassed += 1;
    summary.pagesScanned += 1;

    if (!options.reviewMode && !weakEnough) {
      summary.leadsSkipped += 1;
      continue;
    }

    if (options.reviewMode && verdict === "skip") {
      summary.leadsSkipped += 1;
      continue;
    }

    const ingest = await ingestHitEmails(hit, text, {
      query: options.query,
      region: options.region,
      serpRank: rank,
      weakScore: weakness.score,
      weakSignals: weakness.signals,
      seenEmails,
      dryRun,
    });
    summary.emailsFound += ingest.emailsFound;
    summary.leadsCreated += ingest.leadsCreated;
    summary.leadsSkipped += ingest.leadsSkipped;
    summary.errors.push(...ingest.errors);

    if (
      options.reviewMode &&
      options.ingestReviewInbox &&
      ingest.leadsCreated === 0 &&
      verdict !== "skip"
    ) {
      const primaryEmail = emails[0] ?? null;
      const ok = await ingestReviewLead(hit, text, {
        query: options.query,
        region: options.region,
        serpRank: rank,
        weakScore: weakness.score,
        weakSignals: weakness.signals,
        email: primaryEmail,
        verdict: `${verdict}:${reason}`,
        dryRun,
      });
      if (ok) summary.leadsCreated += 1;
      else summary.leadsSkipped += 1;
    } else if (!options.reviewMode && ingest.emailsFound === 0) {
      summary.leadsSkipped += 1;
    }
  }

  return summary;
}

export async function runSerpProspectDiscover(options?: {
  regions?: SerpProspectRegion[];
  queries?: string[];
  queryPreset?: "default" | "followup";
  maxQueriesPerRegion?: number;
  fetchLimit?: number;
  skipTop?: number;
  take?: number;
  minWeakScore?: number;
  dryRun?: boolean;
  seed?: number;
  reviewMode?: boolean;
  reviewRows?: SerpProspectReviewRow[];
  ingestReviewInbox?: boolean;
}): Promise<SerpProspectBatchResult> {
  const regions = options?.regions ?? serpProspectRegions(true);
  const dryRun = options?.dryRun === true;
  const seenEmails = new Set<string>();
  const runs: SerpProspectRunSummary[] = [];
  const reviewRows = options?.reviewRows ?? [];

  for (const region of regions) {
    const queries =
      options?.queries?.length && regions.length === 1
        ? options.queries
        : options?.queryPreset === "followup"
          ? serpProspectFollowUpQueries(region, options?.maxQueriesPerRegion ?? 3)
          : serpProspectQueries(region, {
              maxQueries: options?.maxQueriesPerRegion ?? 6,
              seed: options?.seed,
            });

    for (const query of queries) {
      runs.push(
        await discoverSerpProspectsForQuery({
          region,
          query,
          fetchLimit: options?.fetchLimit,
          skipTop: options?.skipTop,
          take: options?.take,
          minWeakScore: options?.minWeakScore,
          dryRun,
          seenEmails,
          reviewMode: options?.reviewMode,
          reviewRows,
          ingestReviewInbox: options?.ingestReviewInbox,
        }),
      );
    }
  }

  const totals = runs.reduce(
    (acc, run) => ({
      queries: acc.queries + 1,
      hitsFetched: acc.hitsFetched + run.hitsFetched,
      hitsAfterSlice: acc.hitsAfterSlice + run.hitsAfterSlice,
      weakPassed: acc.weakPassed + run.weakPassed,
      pagesScanned: acc.pagesScanned + run.pagesScanned,
      emailsFound: acc.emailsFound + run.emailsFound,
      leadsCreated: acc.leadsCreated + run.leadsCreated,
      leadsSkipped: acc.leadsSkipped + run.leadsSkipped,
      errors: acc.errors.concat(run.errors),
    }),
    {
      queries: 0,
      hitsFetched: 0,
      hitsAfterSlice: 0,
      weakPassed: 0,
      pagesScanned: 0,
      emailsFound: 0,
      leadsCreated: 0,
      leadsSkipped: 0,
      errors: [] as string[],
    },
  );

  return { runs, totals, reviewRows };
}