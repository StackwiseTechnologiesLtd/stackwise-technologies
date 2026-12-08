import { bookingUrl } from "@/lib/booking";
import { asCompanyVoice } from "@/lib/growth/outreach-voice";
import { isTeddyWebdevOutreach, teddyPortfolioUrl } from "@/lib/growth/portfolio-url";
import { buildReplyDraft, firstName } from "@/lib/growth/drafts";
import { growthAiLog } from "@/lib/growth/ai-debug";
import { isOpenRouterConfigured, openRouterChat, openRouterModel } from "@/lib/growth/openrouter";
import {
  normalizeDiscoveryKeyword,
  type PersonalizedDraftInput,
} from "@/lib/growth/personalized-draft";

export type PersonalizedEmailDraft = {
  subject: string;
  body: string;
  usedAi: boolean;
  aiError?: string;
};

function topicFromPost(bodyText: string): string {
  const line =
    bodyText
      .trim()
      .split(/\n/)
      .map((l) => l.trim())
      .find((l) => l.length >= 12) ?? bodyText.trim();
  return line.slice(0, 80).replace(/\s+/g, " ");
}

function buildFallbackEmail(input: PersonalizedDraftInput): PersonalizedEmailDraft {
  const name = firstName(input.authorName);
  const topic = topicFromPost(input.bodyText || input.roleTitle || "your product work");
  const body = buildReplyDraft({
    authorName: input.authorName,
    bodyText: input.bodyText || `Role: ${input.roleTitle ?? "founder"}`,
    platform: "linkedin",
  });
  return {
    subject: `${name}, quick note on ${topic}`,
    body,
    usedAi: false,
  };
}

function parseEmailDraft(raw: string, fallback: PersonalizedEmailDraft): PersonalizedEmailDraft {
  const subjectMatch = raw.match(/^SUBJECT:\s*(.+)$/im);
  const bodyMatch = raw.match(/\nBODY:\s*\n([\s\S]+)$/i) ?? raw.match(/^BODY:\s*\n([\s\S]+)$/im);
  if (subjectMatch && bodyMatch) {
    return {
      subject: subjectMatch[1].trim().slice(0, 200),
      body: bodyMatch[1].trim(),
      usedAi: true,
    };
  }
  const lines = raw.trim().split(/\n/);
  if (lines.length >= 2 && lines[0].toLowerCase().startsWith("subject:")) {
    return {
      subject: lines[0].replace(/^subject:\s*/i, "").trim().slice(0, 200),
      body: lines.slice(1).join("\n").trim(),
      usedAi: true,
    };
  }
  return { ...fallback, body: raw.trim() || fallback.body, usedAi: true };
}

function minScoreForAiDraft(): number {
  const raw = process.env.GROWTH_MIN_DRAFT_SCORE?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 42;
  return Number.isFinite(n) ? n : 42;
}

export async function buildPersonalizedEmailDraft(
  input: PersonalizedDraftInput,
): Promise<PersonalizedEmailDraft> {
  const fallback = buildFallbackEmail(input);
  const discoveryKeyword = normalizeDiscoveryKeyword(input.contextSummary);

  if (!input.skipScoreThreshold && input.compositeScore < minScoreForAiDraft()) {
    return fallback;
  }

  if (!isOpenRouterConfigured()) {
    return { ...fallback, aiError: "OPENROUTER_API_KEY not configured" };
  }

  const name = firstName(input.authorName);
  const booking = bookingUrl();
  const portfolio = teddyPortfolioUrl();
  const voice = input.voice ?? (isTeddyWebdevOutreach() ? "teddy" : "company");

  const system =
    voice === "teddy"
      ? `You write short cold emails as Daniel Tshikomba (Teddy Webdev). He is the person who would do the work, not an agency.

Rules:
- Write as "I". Sign Daniel. Do not say "we" or mention Stackwise.
- Name one friction you can see on their page. Do not invent metrics, tools, or results.
- Offer to take that work yourself, starting with a short look. Do not quote a price.
- 3–5 short paragraphs; plain language; no "Hope this finds you well"; no hashtags.
- One clear subject line.
- End with the portfolio URL exactly once: ${portfolio}
- Never mention Firecrawl, ICP, or how we found them.

OUTPUT FORMAT (exactly):
SUBJECT: <one line>
BODY:
<email body>`
      : `You write short cold emails as Stackwise Technologies, the company that would be contracted to do the work.

We map the workflow, name the bottleneck, and build the system. A first email asks for a diagnostic. It does not quote a price or list tools.

Rules:
- Write as "we", from the company. The body must not contain "I", "I'm", "Daniel", or "Teddy".
- Sign off as Stackwise Technologies.
- Name one friction you can see on their page. Do not invent metrics, tools they use, or results.
- Offer to take that piece of work as a contractor, starting with a short diagnostic.
- 3–5 short paragraphs; plain language; no "Hope this finds you well"; no hashtags.
- One clear subject line.
- One soft CTA with the booking link exactly once at the end of the body.
- Never mention ICP, keyword search, or how we found them.

OUTPUT FORMAT (exactly):
SUBJECT: <one line>
BODY:
<email body>`;

  const user = `${voice === "teddy" ? "Person" : "Company"}: ${input.authorName}
Role: ${input.roleTitle ?? "unknown"}
Company: ${input.companyName ?? "unknown"}

Profile research:
${input.profileSummary?.trim() || "Use only the post."}

Their post or signal:
${(input.bodyText || "(no post body stored)").slice(0, 1500)}
${
  discoveryKeyword
    ? `\n(Internal — never mention: keyword "${discoveryKeyword}".)`
    : ""
}

Lead fit: ${input.compositeScore}/100
${voice === "teddy" ? `Portfolio URL for the close: ${portfolio}` : `Booking link for the close: ${booking}`}

Write the cold email to ${name}. Voice: ${voice === "teddy" ? "Daniel, personally." : "Stackwise Technologies, the contractor."}`;

  growthAiLog("Drafting outreach email with OpenRouter", {
    author: input.authorName,
    model: openRouterModel(),
  });

  const result = await openRouterChat(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { maxTokens: 650, temperature: 0.65 },
  );

  if ("error" in result) {
    return { ...fallback, aiError: result.error };
  }

  let parsed = parseEmailDraft(result.text, fallback);
  if (voice === "company") {
    parsed = { ...parsed, body: asCompanyVoice(parsed.body) };
  }
  if (voice === "company" && /\bI\b|\bI'm\b|Daniel|Teddy/i.test(parsed.body)) {
    const repaired = await openRouterChat(
      [
        {
          role: "system",
          content:
            "Rewrite the email so it is from Stackwise Technologies. Use we, not I. Do not mention Daniel or Teddy. Keep the same friction and the same booking link. Return SUBJECT and BODY in the same format.",
        },
        { role: "user", content: `SUBJECT: ${parsed.subject}\nBODY:\n${parsed.body}` },
      ],
      { maxTokens: 650, temperature: 0.2 },
    );
    if (!("error" in repaired)) {
      parsed = parseEmailDraft(repaired.text, parsed);
    }
  }
  if (voice === "teddy") {
    if (!parsed.body.includes(portfolio)) {
      parsed = { ...parsed, body: `${parsed.body.trim()}\n\n${portfolio}` };
    }
  } else if (!parsed.body.includes("cal.com") && !parsed.body.includes(booking)) {
    parsed = { ...parsed, body: `${parsed.body.trim()}\n\n${booking}` };
  }
  return parsed;
}
