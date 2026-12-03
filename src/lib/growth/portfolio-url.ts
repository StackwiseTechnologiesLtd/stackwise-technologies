/** Public portfolio for dev/freelance outreach (Teddy Webdev). */
export function teddyPortfolioUrl(): string {
  const raw = process.env.GROWTH_PORTFOLIO_URL?.trim();
  if (raw) return raw.replace(/\/$/, "");
  return "https://teddy-webdev-github-io.vercel.app";
}

export function teddyPortfolioLabel(): string {
  return teddyPortfolioUrl().replace(/^https?:\/\//, "");
}

/** Contractor apply mode: portfolio-first copy instead of agency pitch. */
export function isTeddyWebdevOutreach(): boolean {
  const mode = process.env.GROWTH_OUTREACH_BRAND?.trim().toLowerCase();
  return mode === "teddy-webdev" || mode === "teddy";
}