import { publicSiteBase } from "@/lib/admin/agency-alert-config";
import {
  buildContentDailyDigest,
  formatDigestForEmail,
} from "@/lib/content-calendar/build-daily-digest";
import { ensureDigestPrefsForEmail } from "@/lib/content-calendar/digest-prefs-repository";
import { addDays, isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { expiredLookbackStart } from "@/lib/content-calendar/expired-posts";
import { listContentCalendarPostsForDigest } from "@/lib/content-calendar/repository";
import { listRecentXHarvestSignals } from "@/lib/content-calendar/x-trending-signals";
import { withDbRetry } from "@/lib/db/retry";
import { renderEmailTemplate } from "@/lib/emails/renderTemplate";
import { normalizeAdminEmail } from "@/lib/otp/identity";

export async function buildDigestPreviewForEmail(email: string, siteBaseOverride?: string) {
  const normalized = normalizeAdminEmail(email);
  if (!normalized) throw new Error("Invalid email");

  return withDbRetry("content-digest-preview", async () => {
    const prefs = await ensureDigestPrefsForEmail(normalized);
    const today = startOfDay(new Date());
    const todayIso = isoDateLocal(today);
    const fromIso = expiredLookbackStart(today, prefs.expiredLookbackDays);
    const toIso = isoDateLocal(addDays(today, prefs.lookAheadDays));

    const posts = await listContentCalendarPostsForDigest({ from: fromIso, to: toIso });
    const trendingX = await listRecentXHarvestSignals({ limit: 8, sinceHours: 96 });
    const baseUrl = siteBaseOverride?.trim() || publicSiteBase();

    const payload = buildContentDailyDigest({
      today,
      posts,
      prefs,
      trendingX,
      baseUrl,
    });
    const formatted = formatDigestForEmail(payload);

    const templateMeta = {
      digestSubject: formatted.subject,
      preheader: formatted.preheader,
      emailEyebrow: "Daily brief",
      brandSubtitle: `Content calendar · ${formatted.subject}`,
      footerBelowNote: "You receive this because daily digest is enabled for your admin account.",
      siteBase: baseUrl,
      bodyHtml: formatted.bodyHtml,
      bodyText: formatted.bodyText,
      calendarUrl: payload.calendarUrl,
      settingsUrl: payload.settingsUrl,
    };
    const { htmlBody: fullHtml } = renderEmailTemplate(
      "content-daily-digest",
      "0.0.1",
      templateMeta,
    );

    return {
      payload,
      prefs,
      subject: formatted.subject,
      preheader: formatted.preheader,
      text: formatted.bodyText,
      stats: formatted.stats,
      innerHtml: formatted.bodyHtml,
      emailMetadata: templateMeta,
      html: fullHtml,
      calendarUrl: payload.calendarUrl,
      settingsUrl: payload.settingsUrl,
      displayDate: payload.displayDate,
      quickItems: [
        ...payload.dueToday.slice(0, 3).map((p) => ({
          kind: "due" as const,
          title: p.title,
          scheduledOn: p.scheduledOn,
          thumbnailUrl: p.thumbnailUrl,
        })),
        ...payload.expiredRecycle.slice(0, 2).map((p) => ({
          kind: "expired" as const,
          title: p.title,
          scheduledOn: p.scheduledOn,
          thumbnailUrl: p.thumbnailUrl,
        })),
      ],
    };
  });
}