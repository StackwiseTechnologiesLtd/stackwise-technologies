/** Stable greeting for SSR + client (agency TIMEZONE). */
export function dayPartForTimezone(timeZone: string, at: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: false,
    timeZone,
  }).formatToParts(at);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}