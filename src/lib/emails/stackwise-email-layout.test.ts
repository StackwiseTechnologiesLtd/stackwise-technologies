import { describe, expect, it } from "vitest";
import {
  formatAgencyAttentionEmailBody,
  stackwiseEmailBrandHeaderHtml,
  stackwiseEmailBrandLogoPx,
} from "@/lib/emails/stackwise-email-layout";
import { renderEmailTemplate } from "@/lib/emails/renderTemplate";

describe("stackwise email layout", () => {
  it("renders brand header with hosted icon URL", () => {
    const html = stackwiseEmailBrandHeaderHtml({
      siteBase: "https://stackwisetechnologies.com",
      subtitle: "Agency overview",
    });
    expect(html).toContain("https://stackwisetechnologies.com/icons/apple-touch-icon.png");
    expect(html).toContain("Stackwise");
    expect(html).toContain("Agency overview");
    const logoPx = stackwiseEmailBrandLogoPx(true);
    expect(html).toContain(`width="${logoPx}" height="${logoPx}"`);
    expect(logoPx).toBeGreaterThan(32);
  });

  it("formats agency attention as stat row and cards", () => {
    const { bodyHtml, preheader } = formatAgencyAttentionEmailBody(
      [
        {
          label: "3 open invoices older than 30 days",
          href: "/admin/payment-links",
          tone: "danger",
        },
        {
          label: "2 delivery milestones due within 14 days",
          href: "/admin/projects",
          tone: "warn",
        },
      ],
      "https://stackwisetechnologies.com",
    );
    expect(preheader).toContain("urgent");
    expect(bodyHtml).toContain("Urgent");
    expect(bodyHtml).toContain("Due soon");
    expect(bodyHtml).toContain("Open in admin");
  });

  it("renders agency-attention template with brand header placeholder filled", () => {
    const { htmlBody } = renderEmailTemplate("agency-attention", "0.0.1", {
      itemCount: 2,
      overviewUrl: "https://stackwisetechnologies.com/admin",
      bodyHtml: "<p>test</p>",
      bodyText: "test",
      brandSubtitle: "Agency overview",
      emailEyebrow: "Needs attention",
      siteBase: "https://stackwisetechnologies.com",
    });
    expect(htmlBody).toContain("/icons/apple-touch-icon.png");
    expect(htmlBody).toContain("Needs attention");
    expect(htmlBody).toContain("test</p>");
  });
});