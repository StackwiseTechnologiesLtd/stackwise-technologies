import { describe, expect, it } from "vitest";
import {
  approvalActionHint,
  approvalDecideUrl,
  approvalSummaryHtml,
  isSlackIncomingWebhook,
  slackApprovalText,
} from "@/lib/ops/approval-message";
import {
  approvalExpired,
  hashApprovalToken,
  isApprovalToken,
  newApprovalToken,
} from "@/lib/ops/approval-token";
import { outreachSendMode } from "@/lib/growth/outreach-send-mode";

describe("approval tokens", () => {
  it("issues a 64-char hex token and a stable hash", () => {
    const token = newApprovalToken();
    expect(isApprovalToken(token)).toBe(true);
    expect(hashApprovalToken(token)).toBe(hashApprovalToken(token));
    expect(hashApprovalToken(token)).not.toBe(token);
    expect(isApprovalToken("short")).toBe(false);
  });

  it("treats past timestamps as expired", () => {
    expect(approvalExpired("2020-01-01T00:00:00.000Z", Date.parse("2026-01-01"))).toBe(true);
    expect(approvalExpired("2099-01-01T00:00:00.000Z", Date.parse("2026-01-01"))).toBe(false);
  });
});

describe("approval messages", () => {
  it("builds mail and slack decide links", () => {
    const token = "a".repeat(64);
    expect(approvalDecideUrl("https://stackwisetechnologies.com/", token, "email")).toBe(
      `https://stackwisetechnologies.com/approve/${token}?via=email`,
    );
    expect(approvalDecideUrl("https://stackwisetechnologies.com", token, "slack")).toContain(
      "via=slack",
    );
  });

  it("keeps slack text plain and bounded", () => {
    const text = slackApprovalText({
      title: "Send agreement",
      summary: `<script>alert(1)</script>\n${"x".repeat(2000)}`,
      decideUrl: "https://stackwisetechnologies.com/approve/abc?via=slack",
    });
    expect(text).toContain("Approval needed: Send agreement");
    expect(text).toContain("via=slack");
    expect(text.length).toBeLessThan(1800);
  });

  it("escapes summary html", () => {
    expect(approvalSummaryHtml("a < b & c")).toBe("a &lt; b &amp; c");
  });

  it("describes what approve will do", () => {
    expect(approvalActionHint("contract_send")).toContain("client");
    expect(approvalActionHint("outreach_send")).toContain("outreach");
  });

  it("accepts only Slack incoming webhooks", () => {
    expect(isSlackIncomingWebhook("https://hooks.slack.com/services/T/B/x")).toBe(true);
    expect(isSlackIncomingWebhook("https://example.com/hooks")).toBe(false);
    expect(isSlackIncomingWebhook(undefined)).toBe(false);
  });
});

describe("outreach send mode", () => {
  it("asks by default, drafts when disabled, and sends only when immediate", () => {
    expect(outreachSendMode(undefined, undefined)).toBe("approval");
    expect(outreachSendMode("1", true)).toBe("approval");
    expect(outreachSendMode("0", true)).toBe("dry");
    expect(outreachSendMode(undefined, false)).toBe("dry");
    expect(outreachSendMode("immediate", true)).toBe("immediate");
  });
});
