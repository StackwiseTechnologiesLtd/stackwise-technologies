import { describe, expect, it, afterEach } from "vitest";
import {
  invoiceReminderMinDaysOpen,
  invoiceRemindersEnabled,
} from "@/lib/admin/invoice-reminder-config";

describe("invoice reminder config", () => {
  const prior = { ...process.env };

  afterEach(() => {
    process.env = { ...prior };
  });

  it("is disabled unless AGENCY_REMINDER_CRON is set", () => {
    delete process.env.AGENCY_REMINDER_CRON;
    expect(invoiceRemindersEnabled()).toBe(false);
    process.env.AGENCY_REMINDER_CRON = "1";
    expect(invoiceRemindersEnabled()).toBe(true);
  });

  it("defaults min open days to 7", () => {
    delete process.env.AGENCY_INVOICE_REMINDER_MIN_DAYS;
    expect(invoiceReminderMinDaysOpen()).toBe(7);
    process.env.AGENCY_INVOICE_REMINDER_MIN_DAYS = "14";
    expect(invoiceReminderMinDaysOpen()).toBe(14);
  });
});