import { bookingUrl } from "@/lib/booking";
import {
  formatCalComSlotsForCopy,
  getCalComAvailableSlots,
  getCalComHealth,
} from "@/lib/integrations/cal-com";
import { getCalComKeyExpiryState } from "@/lib/integrations/cal-com-key-expiry";

export async function formatMarcCalComStatus(): Promise<string> {
  const health = await getCalComHealth();
  const lines = ["*Cal.com*"];
  const expiry = getCalComKeyExpiryState();
  if (expiry.message) {
    lines.push(expiry.message);
  }

  if (!health.configured) {
    lines.push(
      "API key not on the Worker — Marc still uses your public booking link in drafts.",
      health.bookingLink,
    );
    return lines.join("\n");
  }
  if (health.error) {
    lines.push(`API error: ${health.error}`);
  } else {
    const count = health.eventTypes.length;
    lines.push(
      `API connected — ${count} event type${count === 1 ? "" : "s"} visible.`,
    );
    for (const event of health.eventTypes.slice(0, 4)) {
      lines.push(
        `• ${event.title} (${event.lengthInMinutes}m) — ${event.slug}`,
      );
    }
  }
  lines.push("", `Default link for outreach: ${health.bookingLink}`);
  lines.push("Say *next slots* to pull openings from your Google-backed calendar.");
  return lines.join("\n");
}

export async function formatMarcCalComSlots(): Promise<string> {
  const link = bookingUrl();
  const { slots, error } = await getCalComAvailableSlots({ limit: 6 });
  if (error && slots.length === 0) {
    return [
      "I couldn't read Cal.com slots.",
      error,
      "",
      `Share the booking link instead: ${link}`,
    ].join("\n");
  }
  if (slots.length === 0) {
    return `No openings in the next week on the default event. Link: ${link}`;
  }
  const hint = formatCalComSlotsForCopy(slots);
  return [
    "*Cal.com openings* (synced with your Google calendar)",
    "",
    slots.map((row) => `• ${row}`).join("\n"),
    "",
    hint,
    "",
    `Book: ${link}`,
    "Paste these times into outreach or LinkedIn drafts when you want specifics.",
  ].join("\n");
}

/** Optional CTA line for email/DM when slots API works. */
export async function calComBookingCtaWithSlots(): Promise<string> {
  const link = bookingUrl();
  if (!process.env.CAL_COM_API_KEY?.trim()) return link;
  const { slots, error } = await getCalComAvailableSlots({ limit: 3 });
  if (error || slots.length === 0) return link;
  return `${link}\n${formatCalComSlotsForCopy(slots)}`;
}