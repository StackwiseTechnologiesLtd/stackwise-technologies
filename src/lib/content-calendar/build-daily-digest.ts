import { addDays, isoDateFromInstant, isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { daysOverdue, isExpiredContentPost } from "@/lib/content-calendar/expired-posts";
import type { ContentCalendarDigestPrefs } from "@/lib/content-calendar/digest-prefs-repository";
import type { XContentTrendSignal } from "@/lib/content-calendar/x-trending-signals";
import { buildDigestEmailParts } from "@/lib/content-calendar/digest-email-layout";
import {
  buildDigestPostMedia,
  type DigestReferenceLink,
} from "@/lib/content-calendar/digest-post-media";
import {
  type ContentCalendarChannel,
  type ContentCalendarPostDetail,
} from "@/lib/content-calendar/types";

export type DigestPostLine = {
  id: string;
  title: string;
  channel: ContentCalendarChannel;
  scheduledOn: string;
  scheduledTime: string | null;
  script: string;
  notes: string;
  kind: "due_today" | "work_today" | "upcoming" | "expired_recycle";
  daysOverdue?: number;
  thumbnailUrl: string | null;
  imageUrls: string[];
  references: DigestReferenceLink[];
  postUrl: string;
};

export type ContentDailyDigestPayload = {
  todayIso: string;
  displayDate: string;
  dueToday: DigestPostLine[];
  workToday: DigestPostLine[];
  upcoming: DigestPostLine[];
  expiredRecycle: DigestPostLine[];
  trendingX: XContentTrendSignal[];
  calendarUrl: string;
  settingsUrl: string;
};

function channelAllowed(
  channel: ContentCalendarChannel,
  prefs: Pick<
    ContentCalendarDigestPrefs,
    "includeLinkedin" | "includeX"
  >,
): boolean {
  if (channel === "linkedin") return prefs.includeLinkedin;
  if (channel === "x") return prefs.includeX;
  return true;
}

function createdOnIso(post: Pick<ContentCalendarPostDetail, "createdAt">): string {
  return isoDateFromInstant(post.createdAt);
}

function scriptPreview(script: string, max = 400): string {
  const t = script.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export function buildContentDailyDigest(options: {
  today?: Date;
  posts: ContentCalendarPostDetail[];
  prefs: ContentCalendarDigestPrefs;
  trendingX: XContentTrendSignal[];
  baseUrl: string;
}): ContentDailyDigestPayload {
  const today = startOfDay(options.today ?? new Date());
  const todayIso = isoDateLocal(today);
  const lookAhead = options.prefs.lookAheadDays;
  const toIso = isoDateLocal(addDays(today, lookAhead));

  const filtered = options.posts.filter((p) => channelAllowed(p.channel, options.prefs));

  const dueToday: DigestPostLine[] = [];
  const workToday: DigestPostLine[] = [];
  const upcoming: DigestPostLine[] = [];
  const expiredRecycle: DigestPostLine[] = [];

  const base = options.baseUrl.replace(/\/$/, "");

  for (const post of filtered) {
    const media = buildDigestPostMedia(post.id, post.assets, base);
    const line: DigestPostLine = {
      id: post.id,
      title: post.title,
      channel: post.channel,
      scheduledOn: post.scheduledOn,
      scheduledTime: post.scheduledTime,
      script: scriptPreview(post.script),
      notes: post.notes.trim(),
      kind: "upcoming",
      thumbnailUrl: media.thumbnailUrl,
      imageUrls: media.imageUrls,
      references: media.references,
      postUrl: media.postUrl,
    };

    if (
      options.prefs.includeExpiredRecycle &&
      isExpiredContentPost(post, todayIso)
    ) {
      const overdue = daysOverdue(post.scheduledOn, todayIso);
      expiredRecycle.push({
        ...line,
        kind: "expired_recycle",
        daysOverdue: overdue,
        notes: line.notes || `Missed ${overdue} day(s) ago — reschedule or publish today.`,
      });
      continue;
    }

    const onCalendar =
      post.status === "scheduled" || post.status === "in_progress";
    const isDueToday = onCalendar && post.scheduledOn === todayIso;
    const isWorkToday =
      onCalendar &&
      createdOnIso(post) === todayIso &&
      post.scheduledOn > todayIso;

    if (isDueToday) {
      dueToday.push({ ...line, kind: "due_today" });
    } else if (isWorkToday) {
      workToday.push({ ...line, kind: "work_today" });
    } else if (
      onCalendar &&
      post.scheduledOn > todayIso &&
      post.scheduledOn <= toIso
    ) {
      upcoming.push({ ...line, kind: "upcoming" });
    }
  }

  const sortLines = (a: DigestPostLine, b: DigestPostLine) => {
    if (a.scheduledOn !== b.scheduledOn) return a.scheduledOn.localeCompare(b.scheduledOn);
    return (a.scheduledTime ?? "").localeCompare(b.scheduledTime ?? "");
  };
  dueToday.sort(sortLines);
  workToday.sort(sortLines);
  upcoming.sort(sortLines);
  expiredRecycle.sort((a, b) => (b.daysOverdue ?? 0) - (a.daysOverdue ?? 0));

  const displayDate = today.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return {
    todayIso,
    displayDate,
    dueToday,
    workToday,
    upcoming,
    expiredRecycle,
    trendingX: options.prefs.includeTrendingX ? options.trendingX : [],
    calendarUrl: `${base}/admin/content-calendar`,
    settingsUrl: `${base}/admin/notifications`,
  };
}

export function formatDigestForEmail(payload: ContentDailyDigestPayload) {
  const parts = buildDigestEmailParts(payload);
  return {
    subject: parts.subject,
    preheader: parts.preheader,
    bodyText: parts.bodyText,
    bodyHtml: parts.bodyHtml,
    statsHtml: parts.statsHtml,
    stats: parts.stats,
  };
}