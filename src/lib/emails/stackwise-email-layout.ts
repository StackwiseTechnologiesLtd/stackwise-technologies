import type { AgencyAttentionItem } from "@/lib/admin/agency-attention";
import { publicSiteBase } from "@/lib/admin/agency-alert-config";

/** Stackwise transactional email tokens (light shell — matches admin / digest). */
export const STACKWISE_EMAIL = {
  canvas: "#eef2f6",
  card: "#ffffff",
  border: "#e2e8f0",
  divider: "#f1f5f9",
  text: "#334155",
  heading: "#0f172a",
  brand: "#541111",
  brandHover: "#3d0c0c",
  muted: "#64748b",
  footnote: "#94a3b8",
  urgent: "#b91c1c",
  urgentBg: "#fef2f2",
  urgentBorder: "#fecaca",
  warn: "#b45309",
  warnBg: "#fffbeb",
  warnBorder: "#fde68a",
  font:
    "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
} as const;

export function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function stackwiseEmailIconUrl(base: string): string {
  const root = base.replace(/\/$/, "");
  return `${root}/icons/apple-touch-icon.png`;
}

/** Logo height aligned to brand title + subtitle block in the header. */
export function stackwiseEmailBrandLogoPx(hasSubtitle: boolean): number {
  const titleBlockPx = Math.round(22 * 1.15);
  if (!hasSubtitle) return titleBlockPx;
  const subtitleBlockPx = 4 + Math.round(13 * 1.4);
  return titleBlockPx + subtitleBlockPx;
}

export function stackwiseEmailBrandHeaderHtml(options: {
  siteBase?: string;
  subtitle?: string;
}): string {
  const base = (options.siteBase ?? publicSiteBase()).replace(/\/$/, "");
  const iconUrl = stackwiseEmailIconUrl(base);
  const subtitle = options.subtitle?.trim() ?? "";
  const logoPx = stackwiseEmailBrandLogoPx(Boolean(subtitle));
  const logoRadius = Math.max(8, Math.round(logoPx * 0.22));

  const subtitleHtml = subtitle
    ? `<div style="font-size:13px;color:${STACKWISE_EMAIL.muted};margin-top:4px;line-height:1.4;">${escapeHtml(subtitle)}</div>`
    : "";

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;padding-bottom:18px;border-bottom:1px solid ${STACKWISE_EMAIL.divider};">
    <tr>
      <td width="${logoPx + 12}" valign="middle" style="padding-right:12px;">
        <img src="${escapeHtml(iconUrl)}" width="${logoPx}" height="${logoPx}" alt="" style="display:block;border-radius:${logoRadius}px;width:${logoPx}px;height:${logoPx}px;" />
      </td>
      <td valign="middle">
        <div style="font-size:22px;font-weight:700;color:${STACKWISE_EMAIL.brand};letter-spacing:-0.02em;line-height:1.15;">Stackwise</div>
        ${subtitleHtml}
      </td>
    </tr>
  </table>`;
}

export function stackwiseEmailInCardFooterHtml(): string {
  return `<div style="font-size:12px;line-height:1.5;color:${STACKWISE_EMAIL.muted};margin-top:20px;padding-top:16px;border-top:1px solid ${STACKWISE_EMAIL.divider};">
    Stackwise Technologies Limited · RC: 9398438<br />
    <a href="mailto:info@stackwisetechnologies.com" style="color:${STACKWISE_EMAIL.muted};">info@stackwisetechnologies.com</a>
  </div>`;
}

export function stackwiseEmailBelowCardFooterHtml(note?: string): string {
  const extra = note
    ? `<br />${escapeHtml(note)}`
    : "";
  return `Stackwise Technologies Limited${extra}`;
}

export function stackwiseEmailPrimaryButtonHtml(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="display:block;text-align:center;background:${STACKWISE_EMAIL.brand};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;">${escapeHtml(label)}</a>`;
}

export function stackwiseEmailEyebrowHtml(label: string): string {
  if (!label.trim()) return "";
  return `<div style="padding:0 0 14px;text-align:center;">
    <div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${STACKWISE_EMAIL.muted};">${escapeHtml(label)}</div>
  </div>`;
}

/** Preheader hidden preview line */
export function stackwiseEmailPreheaderHtml(preheader: string): string {
  if (!preheader.trim()) return "";
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>`;
}

function attentionToneStyles(tone: AgencyAttentionItem["tone"]) {
  if (tone === "danger") {
    return {
      badge: "Urgent",
      badgeColor: STACKWISE_EMAIL.urgent,
      badgeBg: STACKWISE_EMAIL.urgentBg,
      border: STACKWISE_EMAIL.urgentBorder,
      bg: STACKWISE_EMAIL.urgentBg,
      labelWeight: "700",
      labelColor: STACKWISE_EMAIL.urgent,
    };
  }
  if (tone === "warn") {
    return {
      badge: "Due soon",
      badgeColor: STACKWISE_EMAIL.warn,
      badgeBg: STACKWISE_EMAIL.warnBg,
      border: STACKWISE_EMAIL.warnBorder,
      bg: STACKWISE_EMAIL.warnBg,
      labelWeight: "600",
      labelColor: "#92400e",
    };
  }
  return {
    badge: "Review",
    badgeColor: STACKWISE_EMAIL.muted,
    badgeBg: "#f8fafc",
    border: STACKWISE_EMAIL.border,
    bg: "#f8fafc",
    labelWeight: "600",
    labelColor: STACKWISE_EMAIL.brand,
  };
}

function attentionStatsRowHtml(urgent: number, dueSoon: number, total: number): string {
  const cell = (label: string, value: number, accent: string) =>
    `<td style="padding:10px 8px;text-align:center;vertical-align:top;width:33%;">
      <div style="font-size:22px;font-weight:700;color:${accent};line-height:1.2;">${value}</div>
      <div style="font-size:10px;color:${STACKWISE_EMAIL.muted};line-height:1.3;margin-top:4px;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(label)}</div>
    </td>`;

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background:#f8fafc;border-radius:12px;border:1px solid ${STACKWISE_EMAIL.border};">
    <tr>
      ${cell("Urgent", urgent, STACKWISE_EMAIL.urgent)}
      ${cell("Due soon", dueSoon, STACKWISE_EMAIL.warn)}
      ${cell("Total flagged", total, STACKWISE_EMAIL.brand)}
    </tr>
  </table>`;
}

function attentionItemCardHtml(item: AgencyAttentionItem, base: string): string {
  const url = `${base.replace(/\/$/, "")}${item.href}`;
  const s = attentionToneStyles(item.tone);
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 12px;border:1px solid ${s.border};border-radius:12px;background:${s.bg};">
    <tr>
      <td style="padding:14px 16px;">
        <span style="display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${s.badgeColor};background:${s.badgeBg};border:1px solid ${s.border};border-radius:999px;padding:3px 8px;margin-bottom:8px;">${escapeHtml(s.badge)}</span>
        <div style="font-size:14px;font-weight:${s.labelWeight};color:${s.labelColor};line-height:1.45;margin-bottom:10px;">${escapeHtml(item.label)}</div>
        <a href="${escapeHtml(url)}" style="display:inline-block;font-size:13px;font-weight:600;color:${STACKWISE_EMAIL.brand};text-decoration:none;">Open in admin →</a>
      </td>
    </tr>
  </table>`;
}

export function formatAgencyAttentionEmailBody(
  items: AgencyAttentionItem[],
  base: string,
): {
  bodyHtml: string;
  bodyText: string;
  attentionStatsHtml: string;
  preheader: string;
} {
  const urgent = items.filter((i) => i.tone === "danger").length;
  const dueSoon = items.filter((i) => i.tone === "warn").length;
  const attentionStatsHtml = attentionStatsRowHtml(urgent, dueSoon, items.length);

  const bodyText = items
    .map((item) => {
      const url = `${base.replace(/\/$/, "")}${item.href}`;
      return `- ${item.label}\n  ${url}`;
    })
    .join("\n\n");

  const cards = items.map((item) => attentionItemCardHtml(item, base)).join("");
  const bodyHtml = `${attentionStatsHtml}<h2 style="margin:0 0 12px;font-size:11px;font-weight:700;color:${STACKWISE_EMAIL.brand};text-transform:uppercase;letter-spacing:0.08em;">Flagged on overview</h2>${cards}`;

  const preheader =
    urgent > 0
      ? `${urgent} urgent · ${items.length} total items need attention`
      : `${items.length} item${items.length === 1 ? "" : "s"} flagged on agency overview`;

  return { bodyHtml, bodyText, attentionStatsHtml, preheader };
}

/** Metadata merged into every template render. */
export function enrichEmailMetadata(
  metadata: Record<string, unknown>,
): Record<string, unknown> {
  const siteBase =
    typeof metadata.siteBase === "string" && metadata.siteBase
      ? metadata.siteBase
      : publicSiteBase();
  const brandSubtitle =
    metadata.brandSubtitle != null ? String(metadata.brandSubtitle) : "";
  const emailEyebrow =
    metadata.emailEyebrow != null ? String(metadata.emailEyebrow) : "";
  const preheader =
    metadata.preheader != null ? String(metadata.preheader) : "";
  const footerBelowNote =
    metadata.footerBelowNote != null ? String(metadata.footerBelowNote) : "";

  return {
    ...metadata,
    siteBase,
    brandIconUrl: stackwiseEmailIconUrl(siteBase),
    brandHeader: stackwiseEmailBrandHeaderHtml({ siteBase, subtitle: brandSubtitle }),
    emailInCardFooter: stackwiseEmailInCardFooterHtml(),
    emailBelowCardFooter: stackwiseEmailBelowCardFooterHtml(footerBelowNote),
    emailEyebrowHtml: stackwiseEmailEyebrowHtml(emailEyebrow),
    emailPreheaderHtml: stackwiseEmailPreheaderHtml(preheader),
  };
}