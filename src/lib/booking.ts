/** Default Cal.com event URL (override with NEXT_PUBLIC_CAL_COM_BOOKING_URL). */
export const CAL_COM_BOOKING_BASE =
  process.env.NEXT_PUBLIC_CAL_COM_BOOKING_URL ??
  "https://cal.com/stackwise-technologies/30min";

/** Username + event slug from the public booking URL (used by Cal.com slots API). */
export function parseCalComPublicEvent(): { username: string; eventSlug: string } {
  try {
    const url = new URL(CAL_COM_BOOKING_BASE);
    const [username, eventSlug] = url.pathname.split("/").filter(Boolean);
    return {
      username: username ?? "stackwise-technologies",
      eventSlug: eventSlug ?? "30min",
    };
  } catch {
    return { username: "stackwise-technologies", eventSlug: "30min" };
  }
}

/** Always included as a guest on discovery bookings. */
export const MEETING_ALWAYS_INVITEE = "tshikombadaniel@gmail.com";

/**
 * Cal.com booking link with required guest prefilled.
 * @see https://cal.com/help/bookings/prefill-fields
 */
export function bookingUrl(extraGuests: string[] = []): string {
  const url = new URL(CAL_COM_BOOKING_BASE);
  const guests = [MEETING_ALWAYS_INVITEE, ...extraGuests].filter(Boolean);
  for (const email of guests) {
    url.searchParams.append("guests", email);
  }
  return url.toString();
}
