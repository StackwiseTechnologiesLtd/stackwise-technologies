import {
  STACKWISE_EMAIL_OUTER_CLOSE,
  stackwiseEmailOuterOpen,
} from "@/lib/emails/stackwise-email-shells";

export type EmailTemplateParts = {
  html: string;
  txt: string;
  subject: string;
};

const loginOtp001: EmailTemplateParts = {
  subject: "Your Stackwise code: {{otp}}",
  txt: `Your Stackwise verification code is {{otp}}.

It expires in 10 minutes. If you did not request this, you can ignore this email.

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(400, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;margin-bottom:8px;">Your verification code</div>
                <p style="font-size:13px;line-height:1.5;margin:0 0 16px;color:#64748b;">Hi {{displayName}}, use this one-time code to sign in to Stackwise admin.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px;">
                  <tr>
                    <td style="background:linear-gradient(145deg,#fff5f5 0%,#ffffff 55%);border:1px solid #fecaca;border-radius:12px;padding:22px 16px;text-align:center;">
                      <div style="font-size:34px;font-weight:700;letter-spacing:0.32em;padding-left:0.32em;color:#541111;font-variant-numeric:tabular-nums;">{{otp}}</div>
                    </td>
                  </tr>
                </table>
                <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0;">Expires in 10 minutes. If you did not request this, you can ignore this email.</p>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const paymentLink001: EmailTemplateParts = {
  subject: "Payment request {{invoiceNumber}} — Stackwise",
  txt: `{{headline}}

{{body}}

Amount: {{amountUsd}} USD ({{amountLocal}})

Pay here: {{paymentUrl}}

Invoice: {{invoiceNumber}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <p style="font-size:13px;line-height:1.5;margin:12px 0;">{{body}}</p>
                <div style="font-size:12px;color:#64748b;margin:8px 0;">{{lineItemsSummary}}</div>
                <div style="font-size:15px;font-weight:700;margin:12px 0;color:#0f172a;">{{amountUsd}} USD · {{amountLocal}}</div>
                <a href="{{paymentUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">{{ctaLabel}}</a>
                <div style="font-size:12px;color:#64748b;">Invoice {{invoiceNumber}}</div>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const paymentReceipt001: EmailTemplateParts = {
  subject: "{{headline}}",
  txt: `{{headline}}

{{body}}

Amount: {{amountUsd}} USD ({{amountLocal}})
Reference: {{reference}}
Invoice: {{invoiceNumber}}

View & print your receipt (A4): {{receiptUrl}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <p style="font-size:13px;line-height:1.5;margin:12px 0;">{{body}}</p>
                <div style="font-size:12px;color:#64748b;margin:8px 0;">{{lineItemsSummary}}</div>
                <div style="font-size:15px;font-weight:700;margin:12px 0;color:#0f172a;">{{amountUsd}} USD · {{amountLocal}}</div>
                <div style="font-size:12px;color:#64748b;margin-bottom:12px;">Reference: {{reference}}</div>
                <a href="{{receiptUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">View &amp; print receipt</a>
                <p style="font-size:12px;color:#64748b;margin:8px 0 0;line-height:1.45;">Save or print this receipt for your records.</p>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const contractAdminReview001: EmailTemplateParts = {
  subject: "Review draft agreement {{reference}} — Stackwise",
  txt: `{{headline}}

{{body}}

Reference: {{reference}}
Client: {{customerName}}
Title: {{documentTitle}}

Review and approve: {{reviewUrl}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <p style="font-size:13px;line-height:1.5;margin:12px 0;">{{body}}</p>
                <div style="font-size:12px;color:#64748b;margin:8px 0;">{{reference}} · {{customerName}}</div>
                <a href="{{reviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">Review draft</a>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const contractClient001: EmailTemplateParts = {
  subject: "{{headline}} — Stackwise",
  txt: `{{headline}}

{{body}}

Reference: {{reference}}

Review agreement: {{contractUrl}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <p style="font-size:13px;line-height:1.5;margin:12px 0;">{{body}}</p>
                <div style="font-size:12px;color:#64748b;margin-bottom:12px;">Reference {{reference}}</div>
                <a href="{{contractUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">{{ctaLabel}}</a>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const contractFeedback001: EmailTemplateParts = {
  subject: "Client feedback on {{reference}} — Stackwise",
  txt: `{{headline}}

{{body}}

Feedback preview:
{{feedbackPreview}}

Open: {{reviewUrl}}`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <p style="font-size:13px;line-height:1.5;margin:12px 0;">{{body}}</p>
                <div style="font-size:12px;color:#64748b;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;padding:12px;margin:12px 0;white-space:pre-wrap;line-height:1.45;">{{feedbackPreview}}</div>
                <a href="{{reviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;">View in admin</a>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const contractAccepted001: EmailTemplateParts = {
  subject: "Agreement accepted {{reference}} — Stackwise",
  txt: `{{headline}}

{{body}}

Open: {{reviewUrl}}`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <p style="font-size:13px;line-height:1.5;margin:12px 0;">{{body}}</p>
                <a href="{{reviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin-top:16px;">Open engagement</a>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const growthOutreach001: EmailTemplateParts = {
  subject: "{{subjectLine}}",
  txt: `Hi {{displayName}},

{{bodyText}}

— Stackwise Technologies
info@stackwisetechnologies.com`,
  html: `${stackwiseEmailOuterOpen(520, false)}
                {{brandHeader}}
                <p style="font-size:13px;margin:0 0 12px;">Hi {{displayName}},</p>
                {{bodyHtml}}
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const invoiceReminderOwnerSummary001: EmailTemplateParts = {
  subject: "Stackwise: {{sentCount}} payment reminder(s) sent today",
  txt: `{{bodyText}}

Open invoices: {{paymentLinksUrl}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(520, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;margin-bottom:12px;">{{sentCount}} client reminder(s) sent ({{dayKey}})</div>
                {{bodyHtml}}
                <a href="{{paymentLinksUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:20px 0 0;">Open sent invoices</a>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const agencyAttention001: EmailTemplateParts = {
  subject: "Stackwise admin: {{itemCount}} items need attention",
  txt: `The agency overview flagged {{itemCount}} item(s):

{{bodyText}}

Open overview: {{overviewUrl}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(560, true)}
                {{brandHeader}}
                <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#0f172a;">{{itemCount}} item(s) need attention</p>
                <p style="margin:0 0 16px;font-size:13px;color:#64748b;line-height:1.5;">Same checklist as <strong>Due soon</strong> on the admin overview — triage in one pass.</p>
                {{bodyHtml}}
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                  <tr>
                    <td>
                      <a href="{{overviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;">Open admin overview</a>
                    </td>
                  </tr>
                </table>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const contentDailyDigest001: EmailTemplateParts = {
  subject: "{{digestSubject}}",
  txt: `{{bodyText}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(560, true)}
                {{brandHeader}}
                {{bodyHtml}}
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                  <tr>
                    <td>
                      <a href="{{calendarUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;">Open content calendar</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding-top:12px;text-align:center;">
                      <a href="{{settingsUrl}}" style="color:#64748b;font-size:12px;text-decoration:underline;">Notification settings</a>
                    </td>
                  </tr>
                </table>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const opsApproval001: EmailTemplateParts = {
  subject: "Approve: {{headline}} — Stackwise",
  txt: `{{headline}}

{{bodyText}}

Approve or deny (the link opens a confirm step; opening this email does not send anything):
{{decideUrl}}

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(520, false)}
                {{brandHeader}}
                <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
                <div style="font-size:13px;line-height:1.5;margin:12px 0;">{{bodyHtml}}</div>
                <a href="{{decideUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">Review and decide</a>
                <p style="font-size:12px;color:#64748b;line-height:1.45;margin:0;">Opening this email does not send anything. Confirm on the next page.</p>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const deliveryMilestoneComplete001: EmailTemplateParts = {
  subject: "Milestone complete — {{projectTitle}}",
  txt: `Hi {{clientName}},

We completed a milestone on {{projectTitle}}:

{{milestoneTitle}}

View updated progress:
{{portalUrlWithCode}}

Or open {{portalUrl}} and enter code {{accessCode}} (invited email only).

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <p style="font-size:13px;margin:0 0 12px;">Hi {{clientName}},</p>
                <div style="font-size:15px;font-weight:700;color:#541111;margin-bottom:8px;">{{projectTitle}}</div>
                <p style="font-size:13px;color:#64748b;line-height:1.5;margin:0 0 12px;">We marked a milestone complete:</p>
                <p style="font-size:14px;font-weight:600;color:#0f172a;margin:0 0 16px;">{{milestoneTitle}}</p>
                <a href="{{portalUrlWithCode}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">View delivery status</a>
                <p style="font-size:11px;color:#64748b;line-height:1.45;margin:0;">Code <strong>{{accessCode}}</strong> expires in 15 minutes. Use the email address we invited.</p>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const deliveryPortalInvite001: EmailTemplateParts = {
  subject: "Project status — {{projectTitle}}",
  txt: `Hi {{clientName}},

Here is your read-only delivery status for {{projectTitle}}:

One-tap (includes your verification code, valid 15 minutes):
{{portalUrlWithCode}}

Or open the link and enter the code we sent to this inbox:
{{portalUrl}}
Code: {{accessCode}}

Only this email address can request a new code. The invite expires in 90 days.

— Stackwise Technologies`,
  html: `${stackwiseEmailOuterOpen(440, false)}
                {{brandHeader}}
                <p style="font-size:13px;margin:0 0 12px;">Hi {{clientName}},</p>
                <div style="font-size:15px;font-weight:700;color:#541111;margin-bottom:8px;">{{projectTitle}}</div>
                <p style="font-size:13px;color:#64748b;line-height:1.5;margin:0 0 16px;">Your milestone list is private. Use the button below (code built in) or enter code <strong style="color:#0f172a;font-weight:700;">{{accessCode}}</strong> after opening the link — only for <strong style="color:#0f172a;">this email address</strong>.</p>
                <a href="{{portalUrlWithCode}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;border-radius:8px;padding:14px 20px;margin:16px 0;">Open project status</a>
                <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0 0 8px;text-align:center;"><a href="{{portalUrl}}" style="color:#64748b;">Open without code</a> (you will verify by email)</p>
                <p style="font-size:11px;color:#64748b;line-height:1.45;margin:0;border-top:1px solid #f1f5f9;padding-top:16px;">Code expires in 15 minutes. Invite link expires in 90 days. Do not forward publicly.</p>
                {{emailInCardFooter}}
${STACKWISE_EMAIL_OUTER_CLOSE}`,
};

const TEMPLATES: Record<string, Record<string, EmailTemplateParts>> = {
  "invoice-reminder-owner-summary": { "0.0.1": invoiceReminderOwnerSummary001 },
  "agency-attention": { "0.0.1": agencyAttention001 },
  "ops-approval": { "0.0.1": opsApproval001 },
  "content-daily-digest": { "0.0.1": contentDailyDigest001 },
  "login-otp": { "0.0.1": loginOtp001 },
  "payment-link": { "0.0.1": paymentLink001 },
  "payment-receipt": { "0.0.1": paymentReceipt001 },
  "contract-admin-review": { "0.0.1": contractAdminReview001 },
  "contract-client": { "0.0.1": contractClient001 },
  "contract-feedback": { "0.0.1": contractFeedback001 },
  "contract-accepted": { "0.0.1": contractAccepted001 },
  "growth-outreach": { "0.0.1": growthOutreach001 },
  "delivery-portal-invite": { "0.0.1": deliveryPortalInvite001 },
  "delivery-milestone-complete": { "0.0.1": deliveryMilestoneComplete001 },
};

export function getEmailTemplate(
  template: string,
  version: string,
): EmailTemplateParts {
  const parts = TEMPLATES[template]?.[version];
  if (!parts) {
    throw new Error(`Unknown email template: ${template}@${version}`);
  }
  return parts;
}
