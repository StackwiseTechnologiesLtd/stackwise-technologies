import { agencyAlertRecipients } from "@/lib/admin/agency-alert-config";
import { zonedDayKey } from "@/lib/ops/daily-outreach";

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw?.trim()) return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function invoiceRemindersEnabled(): boolean {
  const raw = process.env.AGENCY_REMINDER_CRON?.trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes";
}

export function invoiceReminderMinDaysOpen(): number {
  return parsePositiveInt(process.env.AGENCY_INVOICE_REMINDER_MIN_DAYS, 7);
}

/** Stop reminding after this many days open (still unpaid). */
export function invoiceReminderMaxAgeDays(): number {
  return parsePositiveInt(process.env.AGENCY_INVOICE_REMINDER_MAX_AGE_DAYS, 120);
}

export function invoiceReminderIncludeTestLinks(): boolean {
  const raw = process.env.AGENCY_INVOICE_REMINDER_INCLUDE_TEST?.trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes";
}

export function invoiceReminderOwnerSummary(): boolean {
  const raw = process.env.AGENCY_INVOICE_REMINDER_OWNER_SUMMARY?.trim().toLowerCase();
  if (raw === "0" || raw === "false" || raw === "no") return false;
  return true;
}

export function invoiceReminderDayKey(now = new Date()): string {
  const timeZone = process.env.TIMEZONE || "Africa/Nairobi";
  return zonedDayKey(now, timeZone);
}

export function invoiceReminderOwnerRecipients(): string[] {
  return agencyAlertRecipients();
}