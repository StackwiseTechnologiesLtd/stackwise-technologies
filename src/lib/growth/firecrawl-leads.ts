import { firecrawlScrapeMarkdown, firecrawlSearch } from "@/lib/integrations/firecrawl-client";
import {
  getIcpConfig,
  ingestSignal,
  leadEmailExists,
  signalAlreadyIngested,
} from "@/lib/growth/repository";
import {
  extractPlausibleEmails,
  validateRecipientEmail,
} from "@/lib/growth/recipient-email";
import { scoreLead } from "@/lib/growth/scoring";

export type FirecrawlDiscoverResult = {
  query: string;
  pagesScanned: number;
  emailsFound: number;
  leadsCreated: number;
  leadsSkipped: number;
  errors: string[];
};

function extractEmails(text: string): string[] {
  return extractPlausibleEmails(text);
}

function personName(title: string | undefined, email: string): string {
  const fromEmail = nameFromEmail(email);
  const headline = title?.trim() ?? "";
  const words = headline.split(/\s+/).filter(Boolean);
  if (!headline || words.length > 8 || headline.includes(":")) return fromEmail;
  return headline.slice(0, 120);
}

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "there";
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length === 0) return "there";
  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function companyFromUrl(url: string): string | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (/reddit\.com|redd\.it/i.test(host)) {
      const path = new URL(url).pathname;
      const sub = path.match(/^\/r\/([^/]+)/i)?.[1];
      if (sub) return `r/${sub}`;
    }
    const segment = host.split(".")[0];
    if (!segment || segment.length < 2) return null;
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  } catch {
    return null;
  }
}

function isRedditUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.endsWith("reddit.com") || host.endsWith("redd.it");
  } catch {
    return false;
  }
}

/** Low-signal hosts for Teddy / company email discovery (builders, marketplaces). */
const DISCOVERY_URL_BLOCK_RE =
  /(?:^|\.)(?:wix\.com|webneed\.com|squarespace\.com|weebly\.com|godaddy\.com|shopify\.com|wordpress\.com|fiverr\.com|upwork\.com|indeed\.com|glassdoor\.com|clutch\.co|microsoft\.com|live\.com|google\.com|facebook\.com|linkedin\.com|youtube\.com|wikipedia\.org|amazon\.com|yelp\.com|angi\.com|bbb\.org)$/i;

/** The site's /contact page, when the result itself has no address. */
function contactPageUrl(pageUrl: string): string | null {
  try {
    const page = new URL(pageUrl);
    if (/contact|get-in-touch|enquir/i.test(page.pathname)) return null;
    return new URL("/contact", page.origin).href;
  } catch {
    return null;
  }
}

export function isBlockedDiscoveryUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return DISCOVERY_URL_BLOCK_RE.test(host);
  } catch {
    return false;
  }
}

export async function discoverFirecrawlLeads(options: {
  query: string;
  limit?: number;
  /** Restrict to reddit.com / redd.it URLs and prefix search with site:reddit.com */
  redditOnly?: boolean;
}): Promise<FirecrawlDiscoverResult> {
  let query = options.query.trim();
  if (!query) throw new Error("Search query is required");

  const redditOnly = options.redditOnly === true;
  if (redditOnly && !/\bsite:reddit\.com\b/i.test(query)) {
    query = `site:reddit.com ${query}`;
  }

  const limit = Math.min(20, Math.max(1, options.limit ?? 10));
  const hits = await firecrawlSearch(query, { limit, scrapeMarkdown: true });
  const config = await getIcpConfig();

  const summary: FirecrawlDiscoverResult = {
    query,
    pagesScanned: 0,
    emailsFound: 0,
    leadsCreated: 0,
    leadsSkipped: 0,
    errors: [],
  };

  const seenEmails = new Set<string>();

  for (const hit of hits) {
    if (redditOnly && hit.url && !isRedditUrl(hit.url)) {
      summary.leadsSkipped += 1;
      continue;
    }
    if (hit.url && isBlockedDiscoveryUrl(hit.url)) {
      summary.leadsSkipped += 1;
      continue;
    }
    summary.pagesScanned += 1;
    let text = [hit.title, hit.description, hit.markdown].filter(Boolean).join("\n\n");
    if (!text.trim() && hit.url) {
      try {
        text = await firecrawlScrapeMarkdown(hit.url);
      } catch (error) {
        summary.errors.push(
          `${hit.url}: ${error instanceof Error ? error.message : "scrape failed"}`,
        );
        continue;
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
          summary.errors.push(
            `${contactUrl}: ${error instanceof Error ? error.message : "contact scrape failed"}`,
          );
        }
      }
    }
    const genericInbox = /^(info|hello|contact|enquiries|enquiry|inquiry|office|admin)$/i;
    emails = emails.filter((email) => !/qatest/i.test(email.split("@")[0] ?? ""));
    if (emails.length > 3) {
      emails = emails.filter((email) => genericInbox.test(email.split("@")[0] ?? "")).slice(0, 1);
    }
    summary.emailsFound += emails.length;

    for (const email of emails) {
      const deliverable = await validateRecipientEmail(email);
      if (!deliverable.ok) {
        summary.leadsSkipped += 1;
        continue;
      }
      if (seenEmails.has(email) || (await leadEmailExists(email))) {
        summary.leadsSkipped += 1;
        continue;
      }
      seenEmails.add(email);

      const authorName = personName(hit.title, email);
      const companyName = companyFromUrl(hit.url);
      const bodyText = text.slice(0, 8000) || `Discovered via Firecrawl search: ${query}`;
      const scored = scoreLead({
        roleTitle: null,
        companyName,
        bodyText,
        config,
      });

      try {
        await ingestSignal({
          platform: "linkedin",
          leadSource: "firecrawl",
          sourceUrl: hit.url,
          authorName,
          authorProfileUrl: hit.url,
          companyName: companyName ?? undefined,
          bodyText,
          contextSummary: redditOnly
            ? `firecrawl reddit: ${query}`
            : `firecrawl search: ${query}`,
          email,
          rawPayload: {
            firecrawl: true,
            reddit: redditOnly,
            query,
            compositeScore: scored.compositeScore,
          },
        });
        summary.leadsCreated += 1;
      } catch (error) {
        summary.leadsSkipped += 1;
        summary.errors.push(
          `${email}: ${error instanceof Error ? error.message : "ingest failed"}`,
        );
      }
    }

    const saveRedditPosts =
      redditOnly && process.env.GROWTH_FIRECRAWL_SAVE_REDDIT_POSTS === "1";
    if (saveRedditPosts && emails.length === 0 && hit.url && text.trim().length > 80) {
      if (!/\/comments\//i.test(hit.url)) {
        summary.leadsSkipped += 1;
        continue;
      }
      const authorName = hit.title?.slice(0, 120) || "Reddit post";
      const companyName = companyFromUrl(hit.url);
      const bodyText = text.slice(0, 8000);
      const scored = scoreLead({
        roleTitle: null,
        companyName,
        bodyText,
        config,
      });
      const payload = {
        platform: "linkedin" as const,
        leadSource: "firecrawl" as const,
        sourceUrl: hit.url,
        authorName,
        authorProfileUrl: hit.url,
        companyName: companyName ?? undefined,
        bodyText,
        contextSummary: `firecrawl reddit: ${query}`,
        rawPayload: {
          firecrawl: true,
          reddit: true,
          query,
          compositeScore: scored.compositeScore,
          redditNoEmail: true,
        },
      };
      try {
        if (await signalAlreadyIngested(payload)) {
          summary.leadsSkipped += 1;
          continue;
        }
        await ingestSignal(payload);
        summary.leadsCreated += 1;
      } catch (error) {
        summary.leadsSkipped += 1;
        summary.errors.push(
          `${hit.url}: ${error instanceof Error ? error.message : "ingest failed"}`,
        );
      }
    }
  }

  return summary;
}
