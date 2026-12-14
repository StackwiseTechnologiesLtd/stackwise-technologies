import type { LinkedInSyncItem } from "@/lib/growth/linkedin-inbox-repository";

export type MarcFitAssessment = {
  ok: boolean;
  fit: string;
  friction: string;
  risk: string;
};

export function minScoreForOutreachFit(): number {
  const raw = process.env.GROWTH_MIN_DRAFT_SCORE?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 42;
  return Number.isFinite(n) ? n : 42;
}

function firstMeaningfulLine(text: string | null | undefined, max = 100): string {
  const line =
    (text ?? "")
      .trim()
      .split(/\n/)
      .map((row) => row.trim())
      .find((row) => row.length >= 12) ?? "";
  if (!line) return "No visible friction in harvest text — verify manually.";
  return line.length > max ? `${line.slice(0, max - 1).trim()}…` : line;
}

function topReason(reasons: string[]): string | null {
  const positive = reasons.find(
    (row) =>
      !/excluded|no icp|no strong intent/i.test(row) &&
      /intent|icp|decision-maker|match/i.test(row),
  );
  return positive ?? reasons[0] ?? null;
}

export function assessOutreachLeadFit(input: {
  compositeScore: number;
  scoreReasons: string[];
  companyName: string | null;
  bodyText: string | null;
  roleTitle: string | null;
  email: string | null;
  skipScoreThreshold?: boolean;
}): MarcFitAssessment {
  const friction = firstMeaningfulLine(input.bodyText ?? input.roleTitle);
  const min = minScoreForOutreachFit();
  const reasons = input.scoreReasons ?? [];

  if (!input.email?.trim()) {
    return {
      ok: false,
      fit: input.companyName?.trim() || "Unknown company",
      friction,
      risk: "No deliverable email — can't queue outreach.",
    };
  }

  const excluded = reasons.some((row) => /excluded role/i.test(row));
  if (excluded) {
    return {
      ok: false,
      fit: topReason(reasons) ?? "Role outside ICP",
      friction,
      risk: "Title exclusions fired — wrong persona for Stackwise outreach.",
    };
  }

  if (!input.skipScoreThreshold && input.compositeScore < min) {
    return {
      ok: false,
      fit: `Composite score ${input.compositeScore} (floor ${min})`,
      friction,
      risk: "Weak ICP/intent match — promote or harvest before emailing.",
    };
  }

  const weakContext =
    !(input.bodyText ?? "").trim() && !(input.roleTitle ?? "").trim();
  if (weakContext) {
    return {
      ok: false,
      fit: topReason(reasons) ?? "Thin lead record",
      friction,
      risk: "No post or role context to personalize honestly.",
    };
  }

  const fitLine =
    topReason(reasons) ??
    (input.compositeScore >= min
      ? `Score ${input.compositeScore} — on ICP`
      : "Manual override — score below floor");

  return {
    ok: true,
    fit: fitLine,
    friction,
    risk:
      input.compositeScore < min + 8
        ? "Borderline score — read the draft carefully."
        : "Standard outreach — still needs your yes to send.",
  };
}

const NOISE_NOTIFICATION =
  /\b(liked your|reacted to|commented on your|mentioned you in a post|viewed your profile|new followers?)\b/i;

export function assessLinkedInThreadFit(item: LinkedInSyncItem): MarcFitAssessment {
  const preview = (item.preview ?? "").trim();
  const label = item.senderLabel ?? item.title ?? "LinkedIn contact";
  const friction = preview
    ? preview.length > 100
      ? `${preview.slice(0, 99)}…`
      : preview
    : "No message snippet synced — open the thread before replying.";

  if (item.itemKind === "notification" && NOISE_NOTIFICATION.test(preview)) {
    return {
      ok: false,
      fit: label,
      friction,
      risk: "Social notification, not a conversation — I won't draft a DM reply for this.",
    };
  }

  if (preview.length < 12) {
    return {
      ok: false,
      fit: label,
      friction,
      risk: "Snippet too thin — sync inbox again or pick a message thread.",
    };
  }

  return {
    ok: true,
    fit:
      item.itemKind === "message"
        ? `Active DM thread with ${label}`
        : `Notification worth a reply (${label})`,
    friction,
    risk: "LinkedIn send is manual after approval — keep it peer-to-peer.",
  };
}

export function formatMarcFitBlock(assessment: MarcFitAssessment): string {
  return [
    `Fit: ${assessment.fit}`,
    `Friction: ${assessment.friction}`,
    `Risk: ${assessment.risk}`,
  ].join("\n");
}

export function summarizeOutreachBatch(items: { status: string }[]): {
  waiting: number;
  lowFit: number;
  marcLines: string[];
} {
  const waiting = items.filter((item) => item.status === "awaiting_approval").length;
  const lowFit = items.filter((item) => item.status === "low_fit").length;
  const marcLines: string[] = [];
  if (waiting > 0) {
    marcLines.push(
      `Drafted ${waiting}. Nothing has gone out. Say approve when you want me to send.`,
    );
  }
  if (lowFit > 0) {
    marcLines.push(
      `Skipped ${lowFit} low-fit lead${lowFit === 1 ? "" : "s"} — I won't queue weak outreach. Harvest or promote stronger fits first.`,
    );
  }
  return { waiting, lowFit, marcLines };
}