import { growthAiLog, growthAiLogMultiline } from "@/lib/growth/ai-debug";
import {
  isTeddyWebdevOutreach,
  teddyPortfolioUrl,
} from "@/lib/growth/portfolio-url";
import {
  isOpenRouterConfigured,
  openRouterChat,
  openRouterModel,
} from "@/lib/growth/openrouter";

export type PersonalizedApplyDraftInput = {
  roleTitle: string | null;
  companyName: string | null;
  bodyText: string;
  profileSummary?: string | null;
};

function templateApplyNote(input: PersonalizedApplyDraftInput): string {
  const role = input.roleTitle?.trim() || "this role";
  const company = input.companyName?.trim() || "your team";
  const portfolio = teddyPortfolioUrl();
  if (isTeddyWebdevOutreach()) {
    return `Hi — I'm Daniel, a full-stack engineer interested in ${role} with ${company}. I ship production sites and MVPs (Next.js, Node, Postgres, agent tooling). Portfolio: ${portfolio}`;
  }
  return `Hi — I'm interested in ${role} at ${company}. I've shipped production full-stack products (Next.js, Node, Postgres) for founders moving from MVP to reliable delivery. Portfolio: ${portfolio}`;
}

export async function buildPersonalizedApplyNote(
  input: PersonalizedApplyDraftInput,
): Promise<{ body: string; usedAi: boolean; aiError?: string }> {
  const fallback = templateApplyNote(input);

  if (!isOpenRouterConfigured()) {
    return { body: fallback, usedAi: false };
  }

  const portfolio = teddyPortfolioUrl();
  const system = isTeddyWebdevOutreach()
    ? `You write short job-application notes for Daniel Tshikomba (Teddy Webdev) — full-stack freelancer/founder engineer.

Rules:
- 2–4 short sentences, peer tone, no "Hope this finds you well".
- Reference the role/need; one proof point (CMND agents, Phi OSS, or shipped MVP).
- Include portfolio URL exactly once: ${portfolio}
- No salary asks, no hashtags.
- Do not invent employer facts beyond the job text.
OUTPUT: Only the note text to paste into ATS / DMs.`
    : `You write short job-application notes for Stackwise Technologies (agency: founders → production-ready MVPs).

Rules:
- 2–4 short sentences, peer tone, no "Hope this finds you well".
- Reference the role and company; one concrete proof point about shipping product.
- Include portfolio once if relevant: ${portfolio}
- No salary asks, no attachments language, no hashtags.
- Do not invent employer facts beyond the job text.
OUTPUT: Only the note text the human will paste into Easy Apply / ATS.`;

  const user = `Role: ${input.roleTitle ?? "unknown"}
Company: ${input.companyName ?? "unknown"}
Job text:
${input.bodyText.slice(0, 2500)}
${input.profileSummary ? `Applicant context:\n${input.profileSummary.slice(0, 800)}` : ""}`;

  growthAiLog("apply-note", { model: openRouterModel() });
  growthAiLogMultiline("apply-note-prompt", user);

  const result = await openRouterChat(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { maxTokens: 400, temperature: 0.7 },
  );

  if ("error" in result) {
    growthAiLog("apply-note-error", { error: result.error });
    return { body: fallback, usedAi: false, aiError: result.error };
  }

  const body = result.text.trim() || fallback;
  growthAiLogMultiline("apply-note-out", body);
  return { body, usedAi: Boolean(result.text.trim()) };
}
