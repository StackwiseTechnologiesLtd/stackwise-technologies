export type SerpProspectRegion = "us" | "ca" | "eu";

const SERVICES = [
  "commercial HVAC contractor",
  "dental practice",
  "law firm",
  "accounting firm",
  "roofing company",
  "plumbing company",
  "veterinary clinic",
  "physiotherapy clinic",
  "industrial equipment supplier",
  "logistics company",
] as const;

const US_CITIES = [
  "Austin Texas",
  "Denver Colorado",
  "Phoenix Arizona",
  "Nashville Tennessee",
  "Columbus Ohio",
  "Charlotte North Carolina",
  "Portland Oregon",
  "Salt Lake City Utah",
] as const;

const CA_CITIES = [
  "Calgary Alberta",
  "Edmonton Alberta",
  "Mississauga Ontario",
  "Winnipeg Manitoba",
  "Halifax Nova Scotia",
  "Quebec City Quebec",
] as const;

const EU_LOCALES: { city: string; tld?: string }[] = [
  { city: "Manchester UK", tld: "co.uk" },
  { city: "Bristol UK", tld: "co.uk" },
  { city: "Dublin Ireland", tld: "ie" },
  { city: "Amsterdam Netherlands", tld: "nl" },
  { city: "Munich Germany", tld: "de" },
  { city: "Lyon France", tld: "fr" },
];

function pick<T>(items: readonly T[], count: number, seed: number): T[] {
  const copy = [...items];
  const out: T[] = [];
  let s = seed;
  while (out.length < count && copy.length > 0) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const idx = s % copy.length;
    out.push(copy.splice(idx, 1)[0]!);
  }
  return out;
}

/** Build local-service SERP queries for a region (rotate via seed). */
export function serpProspectQueries(
  region: SerpProspectRegion,
  options?: { maxQueries?: number; seed?: number },
): string[] {
  const max = Math.min(24, Math.max(1, options?.maxQueries ?? 8));
  const seed = options?.seed ?? Math.floor(Date.now() / 86_400_000);

  const services = pick(SERVICES, Math.min(max, SERVICES.length), seed);
  const queries: string[] = [];

  if (region === "us") {
    const cities = pick(US_CITIES, Math.min(max, US_CITIES.length), seed + 7);
    for (let i = 0; i < max; i += 1) {
      const service = services[i % services.length]!;
      const city = cities[i % cities.length]!;
      queries.push(`${service} ${city}`);
    }
    return queries;
  }

  if (region === "ca") {
    const cities = pick(CA_CITIES, Math.min(max, CA_CITIES.length), seed + 11);
    for (let i = 0; i < max; i += 1) {
      const service = services[i % services.length]!;
      const city = cities[i % cities.length]!;
      queries.push(`${service} ${city} Canada`);
    }
    return queries;
  }

  const locales = pick(EU_LOCALES, Math.min(max, EU_LOCALES.length), seed + 13);
  for (let i = 0; i < max; i += 1) {
    const service = services[i % services.length]!;
    const locale = locales[i % locales.length]!;
    const tld = locale.tld ? ` site:.${locale.tld}` : "";
    queries.push(`${service} ${locale.city}${tld}`);
  }
  return queries;
}

export function serpProspectRegions(all: boolean, region?: SerpProspectRegion): SerpProspectRegion[] {
  if (all || !region) return ["us", "ca", "eu"];
  return [region];
}

/** Narrower ICP for review runs (tier-3 US / family-owned, DE physio, CA independents). */
export const SERP_PROSPECT_FOLLOWUP_QUERIES: Record<SerpProspectRegion, string[]> = {
  us: [
    "family owned roofing contractor Wichita Kansas",
    "independent insurance agency Fargo North Dakota",
    "family dental practice Topeka Kansas",
    "locally owned HVAC company Lubbock Texas",
  ],
  ca: [
    "family owned plumbing company Saskatoon Saskatchewan",
    "independent accounting firm Kitchener Ontario",
  ],
  eu: [
    "Physiotherapie Praxis München site:.de",
    "osteopath clinic Bristol site:.co.uk",
    "cabinet comptable Lyon site:.fr",
  ],
};

export function serpProspectFollowUpQueries(
  region: SerpProspectRegion,
  max?: number,
): string[] {
  const list = SERP_PROSPECT_FOLLOWUP_QUERIES[region] ?? [];
  const cap = Math.min(list.length, Math.max(1, max ?? list.length));
  return list.slice(0, cap);
}