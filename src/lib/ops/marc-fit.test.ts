import { describe, expect, it } from "vitest";
import {
  assessLinkedInThreadFit,
  assessOutreachLeadFit,
  formatMarcFitBlock,
} from "@/lib/ops/marc-fit";

describe("marc-fit", () => {
  it("refuses outreach when score is below floor", () => {
    const result = assessOutreachLeadFit({
      compositeScore: 30,
      scoreReasons: ["No strong intent phrase detected"],
      companyName: "Acme",
      bodyText: "We keep losing leads after the contact form submits.",
      roleTitle: "Founder",
      email: "founder@acme.com",
    });
    expect(result.ok).toBe(false);
    expect(result.risk).toMatch(/floor/i);
  });

  it("refuses excluded roles", () => {
    const result = assessOutreachLeadFit({
      compositeScore: 70,
      scoreReasons: ['Excluded role signal: "recruiter"'],
      companyName: "Acme",
      bodyText: "Hiring spam",
      roleTitle: "Recruiter",
      email: "r@acme.com",
    });
    expect(result.ok).toBe(false);
  });

  it("formats fit blocks for Marc", () => {
    const block = formatMarcFitBlock({
      ok: true,
      fit: "Intent: automation",
      friction: "Form drops after submit",
      risk: "Borderline",
    });
    expect(block).toContain("Fit:");
    expect(block).toContain("Friction:");
  });

  it("skips noisy LinkedIn notifications", () => {
    const result = assessLinkedInThreadFit({
      id: "1",
      itemKind: "notification",
      externalKey: "n1",
      senderLabel: null,
      title: "LinkedIn",
      preview: "Someone liked your post",
      threadUrl: null,
      occurredAt: null,
      syncedAt: new Date().toISOString(),
    });
    expect(result.ok).toBe(false);
  });

  it("allows message threads with preview", () => {
    const result = assessLinkedInThreadFit({
      id: "2",
      itemKind: "message",
      externalKey: "m1",
      senderLabel: "Jane",
      title: null,
      preview: "Hey — saw your post on workflow automation for agencies.",
      threadUrl: "https://linkedin.com/messaging/thread/1",
      occurredAt: null,
      syncedAt: new Date().toISOString(),
    });
    expect(result.ok).toBe(true);
  });
});