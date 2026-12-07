import type { ContentDailyDigestPayload, DigestPostLine } from "@/lib/content-calendar/build-daily-digest";
import { contentCalendarChannelLabels, type ContentCalendarChannel } from "@/lib/content-calendar/types";

export type DigestEmailStats = {
  dueToday: number;
  workToday: number;
  expired: number;
  upcoming: number;
  trending: number;
};

export type DigestEmailParts = {
  subject: string;
  preheader: string;
  bodyText: string;
  bodyHtml: string;
  statsHtml: string;
  stats: DigestEmailStats;
};

const CHANNEL_EMAIL_COLOR: Record<ContentCalendarChannel, string> = {
  linkedin: "#0a66c2",
  x: "#141414",
  instagram: "#e85d8a",
  tiktok: "#f97316",
  other: "#64748b",
};

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function digestSubject(payload: ContentDailyDigestPayload): string {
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
  return subject;
}

function digestPreheader(payload: ContentDailyDigestPayload): string {
  const parts: string[] = [];
  if (payload.dueToday.length) parts.push(`${payload.dueToday.length} to publish today`);
  if (payload.workToday.length) parts.push(`${payload.workToday.length} to work on`);
  if (payload.expiredRecycle.length) parts.push(`${payload.expiredRecycle.length} to recycle`);
  if (payload.upcoming.length) parts.push(`${payload.upcoming.length} upcoming`);
  if (parts.length === 0) return "Your daily content calendar brief from Stackwise.";
  return parts.join(" · ");
}

function statsRowHtml(stats: DigestEmailStats): string {
  const cell = (label: string, value: number, accent: string) =>
    `<td style="padding:8px 6px;text-align:center;vertical-align:top;width:20%;">
      <div style="font-size:20px;font-weight:700;color:${accent};line-height:1.2;">${value}</div>
      <div style="font-size:10px;color:#64748b;line-height:1.3;margin-top:4px;text-transform:uppercase;letter-spacing:0.04em;">${escapeHtml(label)}</div>
    </td>`;

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
    <tr>
      ${cell("Publish", stats.dueToday, "#541111")}
      ${cell("Work on", stats.workToday, "#0f766e")}
      ${cell("Recycle", stats.expired, "#b45309")}
      ${cell("Upcoming", stats.upcoming, "#475569")}
      ${cell("X angles", stats.trending, "#7c3aed")}
    </tr>
  </table>`;
}

function channelBadge(channel: ContentCalendarChannel): string {
  const label = contentCalendarChannelLabels[channel];
  const bg = CHANNEL_EMAIL_COLOR[channel];
  return `<span style="display:inline-block;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.03em;color:#fff;background:${bg};border-radius:4px;padding:2px 6px;margin-right:6px;vertical-align:middle;">${escapeHtml(label)}</span>`;
}

const REF_CHIP_LABEL: Record<DigestPostLine["references"][number]["kind"], string> = {
  link: "Web",
  pdf: "PDF",
  video: "Video",
  audio: "Audio",
  file: "File",
};

function referenceLinksHtml(line: DigestPostLine): string {
  if (line.references.length === 0) return "";
  const chips = line.references
    .map((ref) => {
      const tag = REF_CHIP_LABEL[ref.kind];
      return `<a href="${escapeHtml(ref.href)}" style="display:inline-block;font-size:11px;line-height:1.3;color:#334155;text-decoration:none;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:6px;padding:5px 9px;margin:6px 6px 0 0;"><span style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#64748b;margin-right:5px;">${escapeHtml(tag)}</span>${escapeHtml(ref.label)}</a>`;
    })
    .join("");
  return `<div style="margin-top:8px;line-height:1.4;">${chips}</div>`;
}

function postImagesHtml(line: DigestPostLine): string {
  const urls =
    line.imageUrls.length > 0 ? line.imageUrls : line.thumbnailUrl ? [line.thumbnailUrl] : [];
  if (urls.length === 0) return "";

  if (urls.length === 1) {
    return `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:10px 0 0;"><tr>
      <td style="padding:0;">
        <img src="${escapeHtml(urls[0]!)}" alt="" width="156" style="display:block;width:156px;max-width:100%;height:auto;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;" />
      </td>
    </tr></table>`;
  }

  const cells = urls
    .map(
      (url) =>
        `<td style="padding:0 6px 0 0;vertical-align:top;width:${Math.floor(100 / urls.length)}%;">
          <img src="${escapeHtml(url)}" alt="" width="108" style="display:block;width:100%;max-width:108px;height:auto;border-radius:8px;border:1px solid #e2e8f0;background:#f8fafc;" />
        </td>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:10px 0 0;"><tr>${cells}</tr></table>`;
}

function postCard(line: DigestPostLine, showScript: boolean): string {
  const time = line.scheduledTime ? ` · ${escapeHtml(line.scheduledTime)}` : "";
  const overdue =
    line.kind === "expired_recycle" && line.daysOverdue
      ? `<span style="color:#b45309;font-weight:600;"> · ${line.daysOverdue}d overdue</span>`
      : "";
  const border =
    line.kind === "expired_recycle"
      ? "#f59e0b"
      : line.kind === "due_today"
        ? "#541111"
        : line.kind === "work_today"
          ? "#0f766e"
          : "#cbd5e1";

  const scriptBlock =
    showScript && line.script
      ? `<div style="margin-top:10px;padding:12px 14px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;line-height:1.55;color:#334155;white-space:pre-wrap;font-family:Georgia,'Times New Roman',serif;">${escapeHtml(line.script)}</div>`
      : "";

  const notesLine =
    line.notes && !showScript
      ? `<p style="margin:6px 0 0;font-size:12px;color:#64748b;">${escapeHtml(line.notes.split("\n")[0] ?? "")}</p>`
      : "";

  const sideBySideThumb = line.thumbnailUrl && line.imageUrls.length === 1;
  const images = sideBySideThumb ? "" : postImagesHtml(line);
  const refs = referenceLinksHtml(line);
  const openInCalendar = `<p style="margin:8px 0 0;font-size:11px;"><a href="${escapeHtml(line.postUrl)}" style="color:#541111;text-decoration:underline;">Open in calendar</a></p>`;

  const bodyInner = `
        <div style="font-size:14px;font-weight:600;color:#0f172a;line-height:1.4;">${channelBadge(line.channel)}${escapeHtml(line.title)}</div>
        <p style="margin:6px 0 0;font-size:12px;color:#64748b;">${escapeHtml(line.scheduledOn)}${time}${overdue}</p>
        ${images}
        ${refs}
        ${scriptBlock}
        ${notesLine}
        ${openInCalendar}`;

  const thumb = line.thumbnailUrl;
  if (sideBySideThumb && thumb) {
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 12px;">
    <tr>
      <td style="padding:12px 14px;background:#ffffff;border:1px solid #e2e8f0;border-left:4px solid ${border};border-radius:8px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
          <td width="132" valign="top" style="padding:0 14px 0 0;">
            <img src="${escapeHtml(thumb)}" alt="" width="120" style="display:block;width:120px;max-width:100%;height:auto;border-radius:10px;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(15,23,42,0.08);" />
          </td>
          <td valign="top" style="padding:0;">${bodyInner}</td>
        </tr></table>
      </td>
    </tr>
  </table>`;
  }

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 12px;">
    <tr>
      <td style="padding:12px 14px;background:#ffffff;border:1px solid #e2e8f0;border-left:4px solid ${border};border-radius:8px;">
        ${bodyInner}
      </td>
    </tr>
  </table>`;
}

function sectionBlock(title: string, lines: DigestPostLine[], showScript: boolean): string {
  if (lines.length === 0) return "";
  const cards = lines.map((l) => postCard(l, showScript)).join("");
  return `<h3 style="margin:24px 0 10px;font-size:11px;font-weight:700;color:#541111;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(title)}</h3>${cards}`;
}

export function buildDigestEmailParts(payload: ContentDailyDigestPayload): DigestEmailParts {
  const stats: DigestEmailStats = {
    dueToday: payload.dueToday.length,
    workToday: payload.workToday.length,
    expired: payload.expiredRecycle.length,
    upcoming: payload.upcoming.length,
    trending: payload.trendingX.length,
  };

  const sections: string[] = [];
  const htmlParts: string[] = [];

  const pushTextSection = (title: string, lines: DigestPostLine[], showScript: boolean) => {
    if (lines.length === 0) return;
    sections.push(`\n## ${title}\n`);
    for (const line of lines) {
      const ch = contentCalendarChannelLabels[line.channel];
      const time = line.scheduledTime ? ` ${line.scheduledTime}` : "";
      sections.push(`• [${ch}] ${line.title} — ${line.scheduledOn}${time}`);
      for (const img of line.imageUrls) {
        sections.push(`  Image: ${img}`);
      }
      for (const ref of line.references) {
        sections.push(`  ↳ ${ref.label}: ${ref.href}`);
      }
      if (showScript && line.script) sections.push(line.script);
    }
  };

  pushTextSection("Publish today", payload.dueToday, true);
  pushTextSection("Work on today", payload.workToday, true);
  pushTextSection(
    `Missed — recycle (${payload.expiredRecycle.length})`,
    payload.expiredRecycle.slice(0, 8),
    true,
  );
  pushTextSection(`Upcoming`, payload.upcoming.slice(0, 12), false);

  htmlParts.push(sectionBlock("Publish today", payload.dueToday, true));
  htmlParts.push(sectionBlock("Work on today (creating)", payload.workToday, true));

  if (payload.expiredRecycle.length > 0) {
    htmlParts.push(
      sectionBlock(
        `Missed — recycle (${payload.expiredRecycle.length})`,
        payload.expiredRecycle.slice(0, 8),
        true,
      ),
    );
    htmlParts.push(
      `<p style="font-size:12px;color:#64748b;margin:0 0 8px;padding:10px 12px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;">Reschedule from the calendar using <strong>Reschedule missed to today</strong> so scripts don’t go to waste.</p>`,
    );
    sections.push('\nTip: use "Reschedule missed to today" in the content calendar.\n');
  }

  htmlParts.push(sectionBlock(`Upcoming (${payload.upcoming.length})`, payload.upcoming.slice(0, 12), false));

  if (payload.trendingX.length > 0) {
    sections.push("\n## X — harvest angles\n");
    const trendCards = payload.trendingX.slice(0, 5).map((s) => {
      const who = s.authorHandle ? `@${s.authorHandle}` : "X";
      sections.push(`• ${who} (fit ${s.compositeScore}): ${s.bodyPreview}`);
      return `<li style="margin:0 0 10px;font-size:13px;line-height:1.45;color:#334155;"><strong>${escapeHtml(who)}</strong> <span style="color:#64748b;">· fit ${s.compositeScore}</span><br />${escapeHtml(s.bodyPreview)}${s.sourceUrl ? `<br /><a href="${escapeHtml(s.sourceUrl)}" style="color:#541111;font-size:12px;">View post</a>` : ""}</li>`;
    });
    htmlParts.push(
      `<h3 style="margin:24px 0 10px;font-size:11px;font-weight:700;color:#541111;text-transform:uppercase;letter-spacing:0.08em;">X harvest angles</h3><ul style="margin:0;padding:0 0 0 18px;">${trendCards.join("")}</ul>`,
    );
  }

  if (sections.length === 0) {
    sections.push("\nNothing scheduled for today in your filtered channels. Check upcoming in the calendar.\n");
    htmlParts.push(
      `<p style="font-size:14px;color:#64748b;margin:16px 0;padding:16px;text-align:center;background:#f8fafc;border-radius:8px;">Nothing due today in your notification filters. Open the calendar for the full schedule.</p>`,
    );
  }

  const statsHtml = statsRowHtml(stats);

  const bodyHtml = `
    <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#0f172a;">${escapeHtml(payload.displayDate)}</p>
    <p style="margin:0 0 16px;font-size:13px;color:#64748b;line-height:1.5;">Your daily brief — what to publish, what to prepare, and what you missed.</p>
    ${statsHtml}
    ${htmlParts.join("")}
  `;

  const bodyText = `Stackwise content calendar — ${payload.displayDate}

${digestPreheader(payload)}

Calendar: ${payload.calendarUrl}
Settings: ${payload.settingsUrl}

${sections.join("\n")}`;

  return {
    subject: digestSubject(payload),
    preheader: digestPreheader(payload),
    bodyText,
    bodyHtml,
    statsHtml,
    stats,
  };
}