export type LinkedInInboxExtract = {
  messages: Array<{
    externalKey: string;
    senderLabel: string;
    preview: string;
    threadUrl: string | null;
    title: string;
  }>;
  notifications: Array<{
    externalKey: string;
    title: string;
    preview: string;
    occurredLabel: string;
  }>;
};

/** In-page extractors for LinkedIn messaging + notifications (DOM changes often). */
export function growthLinkedInInboxExtractInPage(): LinkedInInboxExtract {
  messages: Array<{
    externalKey: string;
    senderLabel: string;
    preview: string;
    threadUrl: string | null;
    title: string;
  }>;
  notifications: Array<{
    externalKey: string;
    title: string;
    preview: string;
    occurredLabel: string;
  }>;
} {
  const messages: Array<{
    externalKey: string;
    senderLabel: string;
    preview: string;
    threadUrl: string | null;
    title: string;
  }> = [];
  const notifications: Array<{
    externalKey: string;
    title: string;
    preview: string;
    occurredLabel: string;
  }> = [];

  const msgSelectors = [
    ".msg-conversation-listitem",
    ".msg-conversation-card",
    "[data-control-name='conversation']",
    "li.msg-conversation-listitem",
  ];

  for (const sel of msgSelectors) {
    const nodes = document.querySelectorAll(sel);
    if (nodes.length === 0) continue;
    nodes.forEach((node, index) => {
      const anchor = node.querySelector<HTMLAnchorElement>("a[href*='/messaging/']");
      const sender =
        node.querySelector<HTMLElement>(
          ".msg-conversation-listitem__participant-names, .msg-conversation-card__participant-names, h3, .truncate",
        )?.textContent?.trim() ?? "Unknown";
      const preview =
        node.querySelector<HTMLElement>(
          ".msg-conversation-card__message-snippet, .msg-conversation-listitem__message-snippet, p",
        )?.textContent?.trim() ?? "";
      if (!preview && !sender) return;
      const threadUrl = anchor?.href ?? null;
      const externalKey = threadUrl ?? `msg:${sender}:${preview.slice(0, 48)}:${index}`;
      if (messages.some((row) => row.externalKey === externalKey)) return;
      messages.push({
        externalKey,
        senderLabel: sender,
        preview: preview.slice(0, 500),
        threadUrl,
        title: sender,
      });
    });
    if (messages.length > 0) break;
  }

  const notifSelectors = [
    ".nt-card",
    "[data-test-notification-item]",
    ".notifications-list__item",
    "article.nt-card",
  ];

  for (const sel of notifSelectors) {
    const nodes = document.querySelectorAll(sel);
    if (nodes.length === 0) continue;
    nodes.forEach((node, index) => {
      const title =
        node.querySelector<HTMLElement>("strong, h3, .nt-card__headline")?.textContent?.trim() ??
        "";
      const preview =
        node.querySelector<HTMLElement>("p, .nt-card__text, span")?.textContent?.trim() ?? "";
      const occurredLabel =
        node.querySelector<HTMLElement>("time, .time-badge")?.textContent?.trim() ?? "";
      if (!title && !preview) return;
      const externalKey = `notif:${title.slice(0, 40)}:${preview.slice(0, 40)}:${index}`;
      if (notifications.some((row) => row.externalKey === externalKey)) return;
      notifications.push({
        externalKey,
        title: title.slice(0, 240),
        preview: preview.slice(0, 500),
        occurredLabel,
      });
    });
    if (notifications.length > 0) break;
  }

  return { messages: messages.slice(0, 40), notifications: notifications.slice(0, 40) };
}