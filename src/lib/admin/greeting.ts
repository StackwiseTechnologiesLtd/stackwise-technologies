export function greetingName(email: string): string {
  const local = email.split("@")[0] ?? "";
  const bit = local.split(/[.+_-]/)[0];
  if (!bit) return "there";
  return bit.charAt(0).toUpperCase() + bit.slice(1).toLowerCase();
}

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

export function adminGreetingHeading(email: string, timeZone: string, at?: Date): string {
  const dayPart = dayPartForTimezone(timeZone, at);
  const name = greetingName(email);
  return `Good ${dayPart}, ${name}`;
}