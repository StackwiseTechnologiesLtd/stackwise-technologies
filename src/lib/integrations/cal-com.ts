import { bookingUrl, parseCalComPublicEvent } from "@/lib/booking";
import { getIntegrationApiKey } from "@/lib/integrations/credentials/credentials";

const CAL_API_BASE = "https://api.cal.com/v2";

export type CalComEventType = {
  id: number;
  title: string;
  slug: string;
  lengthInMinutes: number;
  bookingUrl: string | null;
};

export type CalComHealth = {
  configured: boolean;
  bookingLink: string;
  eventTypes: CalComEventType[];
  error: string | null;
};

/**
 * Credentials store first, CAL_COM_API_KEY env fallback (see
 * docs/ops/MARC_INTEGRATION_GUIDE.md, credentials store).
 */
async function apiKey(): Promise<string | null> {
  return getIntegrationApiKey("cal-com");
}

async function calComRequest<T>(
  path: string,
  options: { apiVersion: string; query?: Record<string, string> },
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const key = await apiKey();
  if (!key) {
    return { ok: false, error: "Cal.com API key not configured" };
  }
  const url = new URL(`${CAL_API_BASE}${path}`);
  if (options.query) {
    for (const [k, v] of Object.entries(options.query)) {
      if (v) url.searchParams.set(k, v);
    }
  }
  try {
    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${key}`,
        "cal-api-version": options.apiVersion,
      },
      signal: AbortSignal.timeout(12_000),
    });
    const body = (await response.json()) as {
      status?: string;
      data?: T;
      error?: { message?: string };
      message?: string;
    };
    if (!response.ok) {
      const msg =
        body.error?.message ?? body.message ?? `Cal.com HTTP ${response.status}`;
      return { ok: false, error: msg };
    }
    if (body.status === "error") {
      return { ok: false, error: body.error?.message ?? "Cal.com error" };
    }
    return { ok: true, data: body.data as T };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: message };
  }
}

/** Sync env-only check; use hasCalComApiKey() for store-aware checks. */
export function isCalComApiConfigured(): boolean {
  return Boolean(process.env.CAL_COM_API_KEY?.trim());
}

export async function hasCalComApiKey(): Promise<boolean> {
  return Boolean(await apiKey());
}

export async function listCalComEventTypes(): Promise<
  CalComEventType[] | { error: string }
> {
  const result = await calComRequest<
    Array<{
      id: number;
      title: string;
      slug: string;
      lengthInMinutes: number;
      bookingUrl?: string;
    }>
  >("/event-types", { apiVersion: "2026-06-12" });
  if (!result.ok) return { error: result.error };
  return result.data.map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    lengthInMinutes: row.lengthInMinutes,
    bookingUrl: row.bookingUrl ?? null,
  }));
}

export async function getCalComAvailableSlots(input?: {
  daysAhead?: number;
  timeZone?: string;
  limit?: number;
}): Promise<{ slots: string[]; error: string | null }> {
  const days = Math.min(14, Math.max(3, input?.daysAhead ?? 7));
  const timeZone = input?.timeZone?.trim() || process.env.TIMEZONE || "Africa/Nairobi";
  const limit = Math.min(12, Math.max(1, input?.limit ?? 6));
  const { username, eventSlug } = parseCalComPublicEvent();
  const start = new Date();
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + days);
  const startIso = start.toISOString().slice(0, 10);
  const endIso = end.toISOString().slice(0, 10);

  const query: Record<string, string> = {
    eventTypeSlug: eventSlug,
    username,
    start: startIso,
    end: endIso,
    timeZone,
  };
  const eventTypeId = process.env.CAL_COM_EVENT_TYPE_ID?.trim();
  if (eventTypeId) {
    delete query.eventTypeSlug;
    delete query.username;
    query.eventTypeId = eventTypeId;
  }

  const result = await calComRequest<Record<string, Array<{ start: string }>>>(
    "/slots",
    { apiVersion: "2024-09-04", query },
  );
  if (!result.ok) {
    if (!(await hasCalComApiKey())) {
      return {
        slots: [],
        error:
          "Cal.com API key not configured (add it in Admin → Integrations credentials, or set CAL_COM_API_KEY)",
      };
    }
    return { slots: [], error: result.error };
  }

  const slots: string[] = [];
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const daysSorted = Object.keys(result.data).sort();
  for (const day of daysSorted) {
    for (const slot of result.data[day] ?? []) {
      if (!slot.start) continue;
      const when = new Date(slot.start);
      if (Number.isNaN(when.getTime())) continue;
      slots.push(formatter.format(when));
      if (slots.length >= limit) return { slots, error: null };
    }
  }
  return { slots, error: null };
}

export async function getCalComHealth(): Promise<CalComHealth> {
  const bookingLink = bookingUrl();
  if (!(await hasCalComApiKey())) {
    return {
      configured: false,
      bookingLink,
      eventTypes: [],
      error:
        "Cal.com API key not configured (Marc uses the public booking link only)",
    };
  }
  const listed = await listCalComEventTypes();
  if ("error" in listed) {
    return {
      configured: true,
      bookingLink,
      eventTypes: [],
      error: listed.error,
    };
  }
  return {
    configured: true,
    bookingLink,
    eventTypes: listed,
    error: null,
  };
}

export function formatCalComSlotsForCopy(slots: string[]): string {
  if (slots.length === 0) return "";
  if (slots.length === 1) return `Next opening: ${slots[0]}.`;
  return `Next openings: ${slots.slice(0, 3).join("; ")}.`;
}