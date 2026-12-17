import { agencyAlertRecipients, publicSiteBase } from "@/lib/admin/agency-alert-config";
import {
  buildContentDailyDigest,
  formatDigestForEmail,
} from "@/lib/content-calendar/build-daily-digest";
import {
  ensureDigestPrefsForEmail,
  listDigestRecipients,
  markDigestSent,
  type ContentCalendarDigestPrefs,
} from "@/lib/content-calendar/digest-prefs-repository";
import { addDays, isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { expiredLookbackStart } from "@/lib/content-calendar/expired-posts";
import { listContentCalendarPostsForDigest } from "@/lib/content-calendar/repository";
import { formatDigestForSlack } from "@/lib/content-calendar/digest-email-layout";
import { postContentDigestToSlack } from "@/lib/content-calendar/digest-slack";
import { listRecentXHarvestSignals } from "@/lib/content-calendar/x-trending-signals";
import { sendEmail } from "@/lib/emails/sendEmail";
import { normalizeAdminEmail } from "@/lib/otp/identity";

export type ContentDailyDigestResult =
  | { ok: true; sent: number; skipped: number; slackPosted: boolean; recipients: string[] }
  | { ok: false; error: string };

function alreadySentToday(prefs: ContentCalendarDigestPrefs, todayIso: string): boolean {
  if (!prefs.lastSentAt) return false;
  return prefs.lastSentAt.slice(0, 10) === todayIso;
}

async function resolveRecipients(todayIso: string): Promise<ContentCalendarDigestPrefs[]> {
  const fromDb = await listDigestRecipients();
  if (fromDb.length > 0) {
    return fromDb.filter((p) => !alreadySentToday(p, todayIso));
  }

  const fallbackEmails = agencyAlertRecipients();
  const out: ContentCalendarDigestPrefs[] = [];
  for (const raw of fallbackEmails) {
    const email = normalizeAdminEmail(raw);
    if (!email) continue;
    const prefs = await ensureDigestPrefsForEmail(email);
    if (!prefs.dailyDigestEnabled) continue;
    if (alreadySentToday(prefs, todayIso)) continue;
    out.push(prefs);
  }
  return out;
}

export async function runContentDailyDigest(options?: {
  force?: boolean;
}): Promise<ContentDailyDigestResult> {
  const today = startOfDay(new Date());
  const todayIso = isoDateLocal(today);
  let recipients = await resolveRecipients(todayIso);

  if (options?.force) {
    const all = await listDigestRecipients();
    recipients = all.length > 0 ? all : recipients;
    if (recipients.length === 0) {
      for (const raw of agencyAlertRecipients()) {
        const email = normalizeAdminEmail(raw);
        if (!email) continue;
        recipients.push(await ensureDigestPrefsForEmail(email));
      }
    }
  }

  if (recipients.length === 0) {
    return { ok: true, sent: 0, skipped: 0, slackPosted: false, recipients: [] };
  }

  const maxLookAhead = Math.max(...recipients.map((r) => r.lookAheadDays), 7);
  const maxLookback = Math.max(...recipients.map((r) => r.expiredLookbackDays), 60);
  const fromIso = expiredLookbackStart(today, maxLookback);
  const toIso = isoDateLocal(addDays(today, maxLookAhead));
  const posts = await listContentCalendarPostsForDigest({ from: fromIso, to: toIso });
  const trendingX = await listRecentXHarvestSignals({ limit: 8, sinceHours: 96 });
  const baseUrl = publicSiteBase();

  let sent = 0;
  let skipped = 0;
  let slackText = "";

  for (const prefs of recipients) {
    if (!options?.force && alreadySentToday(prefs, todayIso)) {
      skipped += 1;
      continue;
    }

    const payload = buildContentDailyDigest({
      today,
      posts,
      prefs,
      trendingX,
      baseUrl,
    });
    const formatted = formatDigestForEmail(payload);
    if (!slackText) slackText = formatDigestForSlack(payload);

    await sendEmail({
      to: prefs.email,
      template: "content-daily-digest",
      version: "0.0.1",
      metadata: {
        digestSubject: formatted.subject,
        preheader: formatted.preheader,
        emailEyebrow: "Daily brief",
        brandSubtitle: `Content calendar · ${formatted.subject}`,
        footerBelowNote: "You receive this because daily digest is enabled for your admin account.",
        bodyText: formatted.bodyText,
        bodyHtml: formatted.bodyHtml,
        calendarUrl: payload.calendarUrl,
        settingsUrl: payload.settingsUrl,
      },
    });
    await markDigestSent(prefs.email);
    sent += 1;
  }

  let slackPosted = false;
  if (slackText) {
    try {
      const slackResult = await postContentDigestToSlack(slackText);
      slackPosted = slackResult.sent;
    } catch (error) {
      console.error("[content-digest] slack failed", error);
    }
  }

  return {
    ok: true,
    sent,
    skipped,
    slackPosted,
    recipients: recipients.map((r) => r.email),
  };
}