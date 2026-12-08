export type OutreachVoice = "teddy" | "company";

const TEDDY_PAGE =
  /\bsend me a note\b|\bsomeone staying involved\b|\b(i'm|i am) a (freelancer|founder|developer)\b|\blooking for (a |an )?(developer|freelancer)\b|\bhire (a |an )?(developer|freelancer)\b|\bmy freelance\b/i;

const COMPANY_PAGE =
  /\bour (team|clients|customers|staff|business)\b|\bsupport team\b|\bsmall business|\bbooking system\b|\bour website\b/i;

const COMPANY_WINS = /\b(our team|support team|our clients|our customers)\b/i;

/** Teddy when the page is one person. Stackwise when they would hire a company. */
export function chooseOutreachVoice(input: {
  companyName?: string | null;
  authorName?: string | null;
  bodyText?: string | null;
  contextSummary?: string | null;
}): OutreachVoice {
  const text = [input.companyName, input.authorName, input.bodyText, input.contextSummary]
    .filter(Boolean)
    .join("\n");
  const teddy = TEDDY_PAGE.test(text);
  const company = COMPANY_PAGE.test(text);
  if (teddy && company) return COMPANY_WINS.test(text) ? "company" : "teddy";
  if (teddy) return "teddy";
  return "company";
}

/** Company mail speaks as Stackwise even when the model slips into "I". */
export function asCompanyVoice(body: string): string {
  const spoken = body
    .replace(/\bI’m\b/g, "We're")
    .replace(/\bI've\b/g, "We've")
    .replace(/\bI’d\b/g, "We'd")
    .replace(/\bI'm\b/g, "We're")
    .replace(/\bI'd\b/g, "We'd")
    .replace(/\bI\b/g, "We")
    .replace(/\b[Mm]y\b/g, "our")
    .replace(/\b[Mm]e\b/g, "us")
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/Daniel|Teddy/i.test(sentence))
    .join(" ");
  if (/stackwise/i.test(spoken)) return spoken.trim();
  return `${spoken.trim()}\n\nStackwise Technologies`;
}

/** Don't greet a headline or a role inbox as if it were a person. */
export function outreachAddressee(name: string, companyName?: string | null): string {
  const trimmed = name.trim();
  const company = companyName?.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (
    company &&
    (words.length > 6 || trimmed.includes("?") || trimmed.includes(":") || /^(info|support|hello|contact|sales)$/i.test(trimmed))
  ) {
    return company;
  }
  return trimmed || company || "there";
}
