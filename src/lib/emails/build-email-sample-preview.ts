import { previewAgencyAlertDigest } from "@/lib/admin/run-agency-alert-digest";
import { publicSiteBase } from "@/lib/admin/agency-alert-config";
import type { AgencyAttentionItem } from "@/lib/admin/agency-attention";
import {
  buildContentDailyDigest,
  formatDigestForEmail,
} from "@/lib/content-calendar/build-daily-digest";
import type { ContentCalendarDigestPrefs } from "@/lib/content-calendar/digest-prefs-repository";
import type { XContentTrendSignal } from "@/lib/content-calendar/x-trending-signals";
import {
  EMAIL_SAMPLE_CATALOG,
  getEmailSampleCatalogEntry,
  type EmailSampleId,
} from "@/lib/emails/email-sample-catalog";
import { renderEmailTemplate } from "@/lib/emails/renderTemplate";
import { formatAgencyAttentionEmailBody } from "@/lib/emails/stackwise-email-layout";

const FIXTURE_ATTENTION: AgencyAttentionItem[] = [
  {
    label: "2 Marc sends waiting on you",
    href: "/admin/approvals",
    tone: "danger",
  },
  {
    label: "3 open invoices older than 7 days",
    href: "/admin/payment-links?bucket=sent&stale=7",
    tone: "warn",
  },
  {
    label: "1 delivery milestone due within 14 days",
    href: "/admin/projects",
    tone: "warn",
  },
];

function fixtureDigest() {
  const prefs: ContentCalendarDigestPrefs = {
    email: "ops@stackwisetechnologies.com",
    dailyDigestEnabled: true,
    includeLinkedin: true,
    includeX: true,
    includeTrendingX: true,
    includeExpiredRecycle: true,
    lookAheadDays: 7,
    expiredLookbackDays: 60,
    lastSentAt: null,
    updatedAt: new Date().toISOString(),
  };
  const baseUrl = publicSiteBase();
  const payload = buildContentDailyDigest({
    today: new Date("2026-12-17T08:00:00"),
    baseUrl,
    prefs,
    trendingX: [
      {
        id: "x1",
        authorHandle: "buildinpublic",
        bodyPreview: "Thread on shipping agency tooling without a bloated stack.",
        compositeScore: 82,
        sourceUrl: "https://x.com/example/status/1",
        ingestedAt: new Date().toISOString(),
      },
    ] satisfies XContentTrendSignal[],
    posts: [
      {
        id: "1",
        title: "LinkedIn — case study hook",
        scheduledOn: "2026-12-17",
        scheduledTime: "09:00",
        channel: "linkedin",
        status: "scheduled",
        script: "Three things we fixed on a legacy WordPress + forms stack…",
        notes: "",
        accent: "#0a66c2",
        projectId: null,
        createdAt: "2026-12-10T09:00:00.000Z",
        updatedAt: "2026-12-10T09:00:00.000Z",
        assets: [],
      },
      {
        id: "2",
        title: "Instagram carousel — before/after",
        scheduledOn: "2026-12-17",
        scheduledTime: null,
        channel: "instagram",
        status: "in_progress",
        script: "Slide 1 hook, slide 2 problem, slide 3 outcome.",
        notes: "Waiting on client stills",
        accent: "#e85d8a",
        projectId: null,
        createdAt: "2026-12-15T09:00:00.000Z",
        updatedAt: "2026-12-16T09:00:00.000Z",
        assets: [],
      },
      {
        id: "3",
        title: "Missed X post — recycle",
        scheduledOn: "2026-12-10",
        scheduledTime: "18:00",
        channel: "x",
        status: "scheduled",
        script: "Short take on maintainable admin UIs.",
        notes: "",
        accent: "#141414",
        projectId: null,
        createdAt: "2026-12-05T09:00:00.000Z",
        updatedAt: "2026-12-05T09:00:00.000Z",
        assets: [],
      },
    ],
  });
  const formatted = formatDigestForEmail(payload);
  return { payload, formatted };
}

function sampleMetadata(id: EmailSampleId, base: string): Record<string, string | number> {
  const origin = base.replace(/\/$/, "");

  switch (id) {
    case "login-otp":
      return {
        otp: "847291",
        displayName: "Daniel",
        brandSubtitle: "Secure sign-in",
        preheader: "Your Stackwise admin verification code",
      };
    case "payment-link":
      return {
        brandSubtitle: "Payments · Engineering that delivers",
        headline: "Payment request INV-2026-0042",
        body: "Hi Acme Corp, please use the link below to pay for your Stackwise services via Mobile Money or card.",
        lineItemsSummary: "Website maintenance — $1,200.00",
        amountUsd: "$1,200.00",
        amountLocal: "KES 155,400.00",
        paymentUrl: `${origin}/pay/sample-invoice`,
        invoiceNumber: "INV-2026-0042",
        ctaLabel: "Pay now",
      };
    case "payment-receipt":
      return {
        brandSubtitle: "Payments · Engineering that delivers",
        headline: "Payment received — thank you",
        body: "Hi Acme Corp, we received your payment for invoice INV-2026-0042.",
        lineItemsSummary: "Website maintenance — $1,200.00",
        amountUsd: "$1,200.00",
        amountLocal: "KES 155,400.00",
        reference: "KPAY-8f2a9c",
        receiptUrl: `${origin}/pay/sample-invoice/receipt`,
        invoiceNumber: "INV-2026-0042",
      };
    case "contract-client":
      return {
        brandSubtitle: "Agreements",
        headline: "Software development agreement",
        body: "Hi Jane Client, please review your agreement with Stackwise. Use the link below to read the document and share any comments.",
        reference: "AGR-2026-0018",
        contractUrl: `${origin}/contracts/sample-token`,
        ctaLabel: "Review agreement",
      };
    case "contract-admin-review":
      return {
        brandSubtitle: "Agreements",
        headline: "Review draft AGR-2026-0018",
        body: "AI drafted a Services Agreement for Jane Client (jane@acme.com). Review the text, edit if needed, then approve and send.",
        customerName: "Jane Client",
        reference: "AGR-2026-0018",
        documentTitle: "Software development agreement",
        reviewUrl: `${origin}/admin/contracts/sample-id`,
      };
    case "ops-approval":
      return {
        brandSubtitle: "Needs your permission",
        headline: "Send contract AGR-2026-0018 to Jane Client",
        bodyHtml:
          "<p style='margin:0 0 8px;font-size:13px;line-height:1.5;'>AI drafted a Services Agreement for Jane Client.</p><p style='margin:0;font-size:13px;line-height:1.5;color:#64748b;'>Approving sends this draft to the client.</p>",
        bodyText: "AI drafted a Services Agreement for Jane Client.\n\nApproving sends this draft to the client.",
        decideUrl: `${origin}/admin/approvals/sample-token?via=email`,
      };
    case "delivery-portal-invite": {
      const portalUrl = `${origin}/delivery/${"a".repeat(64)}`;
      const accessCode = "847291";
      return {
        brandSubtitle: "Project delivery",
        clientName: "Jane Client",
        projectTitle: "Acme marketing site relaunch",
        portalUrl,
        portalUrlWithCode: `${portalUrl}?code=${accessCode}`,
        accessCode,
      };
    }
    case "growth-outreach":
      return {
        brandSubtitle: "Engineering that delivers",
        displayName: "Brad",
        subjectLine: "Quick note on your contact flow",
        bodyText:
          "I was on your site this morning — the quote CTA and the contact page tell slightly different stories. We help teams tighten that kind of flow without a rebuild.",
        bodyHtml:
          "<p style='margin:0 0 12px;font-size:14px;line-height:1.55;color:#334155;'>I was on your site this morning — the quote CTA and the contact page tell slightly different stories. We help teams tighten that kind of flow without a rebuild.</p><p style='margin:0;font-size:14px;line-height:1.55;color:#334155;'>Open to a 20-minute call this week?</p>",
      };
    case "invoice-reminder-owner-summary":
      return {
        brandSubtitle: "Payment reminders",
        sentCount: 2,
        dayKey: "2026-12-17",
        bodyHtml:
          "<ul style='margin:0;padding-left:18px;font-size:13px;line-height:1.5;color:#334155;'><li>INV-2026-0031 → client@acme.com</li><li>INV-2026-0038 → ops@partner.io</li></ul>",
        bodyText: "INV-2026-0031 → client@acme.com\nINV-2026-0038 → ops@partner.io",
        paymentLinksUrl: `${origin}/admin/payment-links?bucket=sent&stale=7`,
      };
    default:
      return {};
  }
}

export type EmailSamplePreview = {
  id: EmailSampleId;
  label: string;
  description: string;
  previewWidth: number;
  subject: string;
  preheader: string;
  html: string;
  text: string;
  fixtureNote: string;
};

export async function buildEmailSamplePreview(
  id: EmailSampleId,
  options?: { siteBase?: string },
): Promise<EmailSamplePreview> {
  const entry = getEmailSampleCatalogEntry(id);
  const base = options?.siteBase?.trim() || publicSiteBase();

  if (id === "agency-attention") {
    let items = FIXTURE_ATTENTION;
    try {
      const live = await previewAgencyAlertDigest();
      if (live.items.length > 0) items = live.items;
    } catch {
      /* use fixture when overview unavailable */
    }
    const overviewUrl = `${base.replace(/\/$/, "")}/admin`;
    const { bodyHtml, bodyText, preheader } = formatAgencyAttentionEmailBody(items, base);
    const metadata = {
      itemCount: items.length,
      overviewUrl,
      bodyHtml,
      bodyText,
      preheader,
      emailEyebrow: "Needs attention",
      brandSubtitle: "Agency overview · same list as Due soon on /admin",
      footerBelowNote: "Preview only — no email sent.",
      siteBase: base,
    };
    const { subjectLine, htmlBody, textBody } = renderEmailTemplate(
      entry.template,
      entry.version,
      metadata,
    );
    return {
      id,
      label: entry.label,
      description: entry.description,
      previewWidth: entry.previewWidth,
      subject: subjectLine,
      preheader,
      html: htmlBody,
      text: textBody,
      fixtureNote:
        items === FIXTURE_ATTENTION
          ? "Sample attention items (live overview empty or unavailable)."
          : "Live overview items — still not sent.",
    };
  }

  if (id === "content-daily-digest") {
    const { payload, formatted } = fixtureDigest();
    const metadata = {
      digestSubject: formatted.subject,
      preheader: formatted.preheader,
      emailEyebrow: "Daily brief",
      brandSubtitle: `Content calendar · ${formatted.subject}`,
      footerBelowNote: "Preview only — fixture calendar data.",
      bodyHtml: formatted.bodyHtml,
      bodyText: formatted.bodyText,
      calendarUrl: payload.calendarUrl,
      settingsUrl: payload.settingsUrl,
      siteBase: base,
    };
    const { subjectLine, htmlBody, textBody } = renderEmailTemplate(
      entry.template,
      entry.version,
      metadata,
    );
    return {
      id,
      label: entry.label,
      description: entry.description,
      previewWidth: entry.previewWidth,
      subject: subjectLine,
      preheader: formatted.preheader,
      html: htmlBody,
      text: textBody,
      fixtureNote: "Fixture posts (publish + work on + recycle). Use “Live digest” above for your calendar.",
    };
  }

  const fixtureMeta = sampleMetadata(id, base);
  const metadata = {
    ...fixtureMeta,
    siteBase: base,
    footerBelowNote: "Preview only — no email sent.",
  };
  const { subjectLine, htmlBody, textBody } = renderEmailTemplate(
    entry.template,
    entry.version,
    metadata,
  );
  const preheader =
    typeof fixtureMeta.preheader === "string"
      ? fixtureMeta.preheader
      : "Stackwise transactional email preview";

  return {
    id,
    label: entry.label,
    description: entry.description,
    previewWidth: entry.previewWidth,
    subject: subjectLine,
    preheader,
    html: htmlBody,
    text: textBody,
    fixtureNote: "Fixture data — no SMTP.",
  };
}

export function listEmailSampleSummaries() {
  return EMAIL_SAMPLE_CATALOG.map((e) => ({
    id: e.id,
    label: e.label,
    description: e.description,
    previewWidth: e.previewWidth,
  }));
}