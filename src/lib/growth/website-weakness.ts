/** Heuristic “needs a better site” score for SERP prospecting (higher = weaker). */

export type WebsiteWeaknessResult = {
  score: number;
  signals: string[];
};

const BUILDER_HOST_RE =
  /(?:^|\.)(?:wixsite\.com|squarespace\.com|weebly\.com|godaddysites\.com|myshopify\.com|wordpress\.com|webflow\.io|carrd\.co|jimdo\.com|site123\.com)(?::|$)/i;

const BUILDER_TEXT_RE =
  /\b(powered by wix|built with squarespace|create your website with weebly|godaddy website builder)\b/i;

export function assessWebsiteWeakness(input: {
  url: string;
  title?: string;
  description?: string;
  markdown?: string;
}): WebsiteWeaknessResult {
  const signals: string[] = [];
  let score = 0;

  const url = input.url.trim();
  const title = (input.title ?? "").trim();
  const description = (input.description ?? "").trim();
  const markdown = (input.markdown ?? "").trim();
  const text = `${title}\n${description}\n${markdown}`.slice(0, 12_000);

  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:") {
      score += 8;
      signals.push("no_https");
    }
    const host = parsed.hostname.toLowerCase();
    if (BUILDER_HOST_RE.test(host)) {
      score += 22;
      signals.push("builder_host");
    }
  } catch {
    score += 10;
    signals.push("bad_url");
  }

  if (BUILDER_TEXT_RE.test(text)) {
    score += 14;
    signals.push("builder_footer");
  }

  if (!description || description.length < 24) {
    score += 10;
    signals.push("thin_meta_description");
  }

  if (title.length > 0 && title.length < 12) {
    score += 6;
    signals.push("short_title");
  }

  if (/^(home|welcome|homepage|untitled)\b/i.test(title)) {
    score += 12;
    signals.push("generic_title");
  }

  if (markdown.length > 0 && markdown.length < 450) {
    score += 14;
    signals.push("thin_homepage_copy");
  }

  const year = new Date().getFullYear();
  const copyright = text.match(/(?:©|copyright)\s*(?:20)?(\d{2})\b/i);
  if (copyright) {
    const y = Number(copyright[1]);
    const fullYear = y >= 70 ? 1900 + y : 2000 + y;
    if (fullYear < year - 3) {
      score += 12;
      signals.push("stale_copyright");
    }
  }

  if (/\b(lorem ipsum|coming soon|under construction)\b/i.test(text)) {
    score += 18;
    signals.push("placeholder_copy");
  }

  return { score: Math.min(100, score), signals };
}