import type { SerpProspectRegion } from "@/lib/growth/serp-prospect-queries";

export type SerpProspectVerdict = "outreach" | "manual_review" | "skip";

export type SerpProspectReviewRow = {
  region: SerpProspectRegion;
  query: string;
  serpRank: number;
  url: string;
  title: string;
  company: string;
  weakScore: number;
  weakSignals: string;
  emails: string;
  phoneOnly: boolean;
  verdict: SerpProspectVerdict;
  verdictReason: string;
};

const DIRECTORY_HOST_RE =
  /(?:^|\.)(?:yelp\.com|angi\.com|bbb\.org|bestlawyers\.com|lawyers\.com|lawyer\.com|findlaw\.com|avvo\.com|healthgrades\.com|zocdoc\.com|thumbtack\.com|homeadvisor\.com|yellowpages\.com)$/i;

const ENTERPRISE_HOST_HINT =
  /(?:dentons|jonesday|kirkland|bakerlaw|starneslaw|chambers|benchmark)/i;

export function judgeSerpProspectFit(input: {
  url: string;
  title?: string;
  weakScore: number;
  emails: string[];
  textSample: string;
}): { verdict: SerpProspectVerdict; reason: string } {
  let host = "";
  try {
    host = new URL(input.url).hostname.toLowerCase();
  } catch {
    return { verdict: "skip", reason: "invalid_url" };
  }

  if (DIRECTORY_HOST_RE.test(host)) {
    return { verdict: "skip", reason: "directory" };
  }

  const hay = `${input.url} ${input.title ?? ""} ${input.textSample}`.slice(0, 4000);
  if (ENTERPRISE_HOST_HINT.test(hay)) {
    return { verdict: "skip", reason: "enterprise_or_legal_elite" };
  }

  if (/thrive web design|kinetic developed|justia law|martindale/i.test(hay)) {
    return { verdict: "manual_review", reason: "agency_built_site" };
  }

  const hasEmail = input.emails.length > 0;
  const hasPhone = /\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(hay);

  if (input.weakScore >= 22 && hasEmail) {
    return { verdict: "outreach", reason: "weak_site_and_email" };
  }
  if (input.weakScore >= 14 && hasEmail) {
    return { verdict: "manual_review", reason: "moderate_weak_and_email" };
  }
  if (input.weakScore >= 28 && hasPhone) {
    return { verdict: "manual_review", reason: "weak_site_phone_only" };
  }
  if (input.weakScore >= 10 && hasEmail) {
    return { verdict: "manual_review", reason: "low_weak_but_email" };
  }
  if (input.weakScore < 8 && !hasEmail) {
    return { verdict: "skip", reason: "strong_site_no_email" };
  }

  return { verdict: "manual_review", reason: "borderline" };
}

export function serpProspectRowsToCsv(rows: SerpProspectReviewRow[]): string {
  const header =
    "region,query,serp_rank,verdict,verdict_reason,weak_score,weak_signals,emails,phone_only,company,title,url";
  const escape = (value: string) => {
    if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
    return value;
  };
  const lines = rows.map((row) =>
    [
      row.region,
      row.query,
      String(row.serpRank + 1),
      row.verdict,
      row.verdictReason,
      String(row.weakScore),
      row.weakSignals,
      row.emails,
      row.phoneOnly ? "yes" : "no",
      row.company,
      row.title,
      row.url,
    ]
      .map(escape)
      .join(","),
  );
  return [header, ...lines].join("\n");
}