import { addDays, isoDateLocal, startOfDay } from "@/lib/content-calendar/dates";
import { daysOverdue, isExpiredContentPost } from "@/lib/content-calendar/expired-posts";
import type { ContentCalendarDigestPrefs } from "@/lib/content-calendar/digest-prefs-repository";
import type { XContentTrendSignal } from "@/lib/content-calendar/x-trending-signals";
import {
  contentCalendarChannelLabels,
  type ContentCalendarChannel,
  type ContentCalendarPost,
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

function createdOnIso(post: ContentCalendarPost): string {
  return post.createdAt.slice(0, 10);
}

function scriptPreview(script: string, max = 400): string {
  const t = script.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export function buildContentDailyDigest(options: {
  today?: Date;
  posts: ContentCalendarPost[];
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

  for (const post of filtered) {
    const line: DigestPostLine = {
      id: post.id,
      title: post.title,
      channel: post.channel,
      scheduledOn: post.scheduledOn,
      scheduledTime: post.scheduledTime,
      script: scriptPreview(post.script),
      notes: post.notes.trim(),
      kind: "upcoming",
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

    const isDueToday = post.scheduledOn === todayIso && post.status !== "published";
    const isWorkToday =
      createdOnIso(post) === todayIso &&
      post.scheduledOn > todayIso &&
      post.status !== "published";

    if (isDueToday) {
      dueToday.push({ ...line, kind: "due_today" });
    } else if (isWorkToday) {
      workToday.push({ ...line, kind: "work_today" });
    } else if (post.scheduledOn > todayIso && post.scheduledOn <= toIso) {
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

  const base = options.baseUrl.replace(/\/$/, "");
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
    settingsUrl: `${base}/admin/content-calendar#digest-settings`,
  };
}

export function formatDigestForEmail(payload: ContentDailyDigestPayload): {
  subject: string;
  bodyText: string;
  bodyHtml: string;
} {
  const sections: string[] = [];
  const htmlSections: string[] = [];

  const pushSection = (title: string, lines: DigestPostLine[], showScript: boolean) => {
    if (lines.length === 0) return;
    sections.push(`\n## ${title}\n`);
    htmlSections.push(
      `<h3 style="margin:20px 0 8px;font-size:13px;font-weight:700;color:#541111;">${escapeHtml(title)}</h3>`,
    );
    const items: string[] = [];
    const htmlItems: string[] = [];
    for (const line of lines) {
      const ch = contentCalendarChannelLabels[line.channel];
      const time = line.scheduledTime ? ` ${line.scheduledTime}` : "";
      const overdue =
        line.kind === "expired_recycle" && line.daysOverdue
          ? ` (${line.daysOverdue}d overdue)`
          : "";
      const head = `• [${ch}] ${line.title} — ${line.scheduledOn}${time}${overdue}`;
      items.push(head);
      if (showScript && line.script) {
        items.push(`  Post:\n${line.script.split("\n").map((l) => `  ${l}`).join("\n")}`);
      }
      if (line.notes) items.push(`  Notes: ${line.notes.split("\n")[0]}`);

      let html = `<li style="margin:0 0 14px;font-size:13px;line-height:1.45;">
        <span style="font-weight:600;">${escapeHtml(ch)}</span> · ${escapeHtml(line.title)}<br />
        <span style="color:#64748b;font-size:12px;">${escapeHtml(line.scheduledOn)}${escapeHtml(time)}</span>`;
      if (showScript && line.script) {
        html += `<pre style="margin:8px 0 0;padding:10px;background:#f8fafc;border-radius:8px;font-size:12px;white-space:pre-wrap;font-family:inherit;">${escapeHtml(line.script)}</pre>`;
      }
      html += `</li>`;
      htmlItems.push(html);
    }
    sections.push(items.join("\n\n"));
    htmlSections.push(`<ul style="margin:0;padding-left:18px;">${htmlItems.join("")}</ul>`);
  };

  pushSection("Publish today", payload.dueToday, true);
  pushSection("Work on today (creating)", payload.workToday, true);
  if (payload.expiredRecycle.length > 0) {
    pushSection(
      `Missed — recycle (${payload.expiredRecycle.length})`,
      payload.expiredRecycle.slice(0, 8),
      true,
    );
    sections.push(
      "\nTip: open the calendar → “Reschedule missed to today” or drag posts to a new day.\n",
    );
    htmlSections.push(
      `<p style="font-size:12px;color:#64748b;margin:8px 0 0;">Open the calendar and use <strong>Reschedule missed to today</strong> so scripts don’t go to waste.</p>`,
    );
  }
  pushSection(`Upcoming (${payload.upcoming.length})`, payload.upcoming.slice(0, 12), false);

  if (payload.trendingX.length > 0) {
    sections.push("\n## X — relevant harvest signals\n");
    htmlSections.push(
      `<h3 style="margin:20px 0 8px;font-size:13px;font-weight:700;color:#541111;">X — trending / harvest angles</h3>`,
    );
    const trendLines: string[] = [];
    const trendHtml: string[] = [];
    for (const s of payload.trendingX.slice(0, 5)) {
      const who = s.authorHandle ? `@${s.authorHandle}` : "X post";
      trendLines.push(`• ${who} (fit ${s.compositeScore}): ${s.bodyPreview}`);
      if (s.sourceUrl) trendLines.push(`  ${s.sourceUrl}`);
      trendHtml.push(`<li style="margin:0 0 10px;font-size:12px;line-height:1.45;">
        <strong>${escapeHtml(who)}</strong> — ${escapeHtml(s.bodyPreview)}
        ${s.sourceUrl ? `<br /><a href="${escapeHtml(s.sourceUrl)}" style="color:#64748b;">${escapeHtml(s.sourceUrl)}</a>` : ""}
      </li>`);
    }
    sections.push(trendLines.join("\n"));
    htmlSections.push(`<ul style="margin:0;padding-left:18px;">${trendHtml.join("")}</ul>`);
  }

  if (sections.length === 0) {
    sections.push("\nNo LinkedIn or X posts due today. Check upcoming in the calendar.\n");
    htmlSections.push(
      `<p style="font-size:13px;color:#64748b;margin:12px 0;">No LinkedIn or X posts due today. Open the calendar for the full schedule.</p>`,
    );
  }

  const bodyText = `Your content calendar — ${payload.displayDate}

Open calendar: ${payload.calendarUrl}
Notification settings: ${payload.settingsUrl}
${sections.join("\n")}`;

  const bodyHtml = `
    <p style="font-size:13px;line-height:1.5;margin:0 0 12px;">${escapeHtml(payload.displayDate)}</p>
    ${htmlSections.join("")}
  `;

  const dueCount = payload.dueToday.length;
  const workCount = payload.workToday.length;
  const expiredCount = payload.expiredRecycle.length;
  let subject = "Your content calendar for today";
  if (dueCount > 0) {
    subject = `Today: ${dueCount} to publish${workCount > 0 ? `, ${workCount} to work on` : ""}`;
  } else if (workCount > 0) {
    subject = `Today: work on ${workCount} post(s)`;
  }
  if (expiredCount > 0) {
    if (dueCount === 0 && workCount === 0) {
      subject = `${expiredCount} missed post(s) to recycle`;
    } else {
      subject += `; ${expiredCount} to recycle`;
    }
  }

  return { subject, bodyText, bodyHtml };
}

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}