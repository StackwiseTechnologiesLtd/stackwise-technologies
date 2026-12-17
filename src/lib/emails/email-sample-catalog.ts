/** Ids for in-browser previews (no SMTP). */
export const EMAIL_SAMPLE_IDS = [
  "agency-attention",
  "content-daily-digest",
  "login-otp",
  "payment-link",
  "payment-receipt",
  "contract-client",
  "contract-admin-review",
  "ops-approval",
  "delivery-portal-invite",
  "growth-outreach",
  "invoice-reminder-owner-summary",
] as const;

export type EmailSampleId = (typeof EMAIL_SAMPLE_IDS)[number];

export type EmailSampleCatalogEntry = {
  id: EmailSampleId;
  label: string;
  description: string;
  template: string;
  version: string;
  previewWidth: number;
};

export const EMAIL_SAMPLE_CATALOG: EmailSampleCatalogEntry[] = [
  {
    id: "agency-attention",
    label: "Agency attention",
    description: "Morning overview alert — same items as Due soon on /admin.",
    template: "agency-attention",
    version: "0.0.1",
    previewWidth: 560,
  },
  {
    id: "content-daily-digest",
    label: "Content daily brief",
    description: "Publish, work on, recycle, and upcoming — fixture data.",
    template: "content-daily-digest",
    version: "0.0.1",
    previewWidth: 560,
  },
  {
    id: "login-otp",
    label: "Admin OTP",
    description: "Sign-in verification code.",
    template: "login-otp",
    version: "0.0.1",
    previewWidth: 440,
  },
  {
    id: "payment-link",
    label: "Payment request",
    description: "Invoice link for clients.",
    template: "payment-link",
    version: "0.0.1",
    previewWidth: 440,
  },
  {
    id: "payment-receipt",
    label: "Payment receipt",
    description: "Paid confirmation + receipt link.",
    template: "payment-receipt",
    version: "0.0.1",
    previewWidth: 440,
  },
  {
    id: "contract-client",
    label: "Agreement (client)",
    description: "Client review link.",
    template: "contract-client",
    version: "0.0.1",
    previewWidth: 440,
  },
  {
    id: "contract-admin-review",
    label: "Agreement (admin review)",
    description: "Draft ready for internal review.",
    template: "contract-admin-review",
    version: "0.0.1",
    previewWidth: 440,
  },
  {
    id: "ops-approval",
    label: "Marc approval",
    description: "Permission gate before send.",
    template: "ops-approval",
    version: "0.0.1",
    previewWidth: 520,
  },
  {
    id: "delivery-portal-invite",
    label: "Delivery portal",
    description: "Client milestone portal link.",
    template: "delivery-portal-invite",
    version: "0.0.1",
    previewWidth: 440,
  },
  {
    id: "growth-outreach",
    label: "Growth outreach",
    description: "Prospect email shell.",
    template: "growth-outreach",
    version: "0.0.1",
    previewWidth: 520,
  },
  {
    id: "invoice-reminder-owner-summary",
    label: "Invoice reminders (owner)",
    description: "Summary after client reminders go out.",
    template: "invoice-reminder-owner-summary",
    version: "0.0.1",
    previewWidth: 520,
  },
];

export function isEmailSampleId(value: string): value is EmailSampleId {
  return (EMAIL_SAMPLE_IDS as readonly string[]).includes(value);
}

export function getEmailSampleCatalogEntry(id: EmailSampleId): EmailSampleCatalogEntry {
  const entry = EMAIL_SAMPLE_CATALOG.find((e) => e.id === id);
  if (!entry) throw new Error(`Unknown email sample: ${id}`);
  return entry;
}