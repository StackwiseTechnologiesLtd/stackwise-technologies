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
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:350px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Engineering that delivers.</div>
          </div>
          <div style="font-size:14px;font-weight:700;margin-bottom:8px;">Your verification code</div>
          <div style="font-size:12px;margin-bottom:16px;">Hi {{displayName}}, use this code to sign in to Stackwise Payments admin.</div>
          <div style="font-size:32px;font-weight:700;letter-spacing:6px;text-align:center;color:#541111;padding:16px 0;">{{otp}}</div>
          <div style="font-size:12px;color:#64748b;line-height:18px;border-top:1px solid #f1f5f9;padding-top:16px;">
            Expires in 10 minutes. If you did not request this, ignore this email.
          </div>
          <div style="font-size:12px;margin-top:8px;">
            Best regards,<br /><strong>Stackwise Technologies</strong>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;line-height:18px;">
          Stackwise Technologies Limited · RC: 9398438<br />
          info@stackwisetechnologies.com
        </td>
      </tr>
    </table>
  </body>
</html>`,
};

const paymentLink001: EmailTemplateParts = {
  subject: "Payment request {{invoiceNumber}} — Stackwise",
  txt: `{{headline}}

{{body}}

Amount: {{amountUsd}} USD ({{amountLocal}})

Pay here: {{paymentUrl}}

Invoice: {{invoiceNumber}}

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:350px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Engineering that delivers.</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <div style="font-size:12px;margin:8px 0;">{{body}}</div>
          <div style="font-size:12px;color:#64748b;margin:8px 0;">{{lineItemsSummary}}</div>
          <div style="font-size:14px;font-weight:700;margin:8px 0;">{{amountUsd}} USD · {{amountLocal}}</div>
          <a href="{{paymentUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;margin:16px 0;">{{ctaLabel}}</a>
          <div style="font-size:12px;color:#64748b;">Invoice {{invoiceNumber}}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited · RC: 9398438</td>
      </tr>
    </table>
  </body>
</html>`,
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
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:350px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <div style="font-size:12px;margin:8px 0;">{{body}}</div>
          <div style="font-size:12px;color:#64748b;margin:8px 0;">{{lineItemsSummary}}</div>
          <div style="font-size:14px;font-weight:700;margin:8px 0;">{{amountUsd}} USD · {{amountLocal}}</div>
          <div style="font-size:12px;color:#64748b;">Reference: {{reference}}</div>
          <a href="{{receiptUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;margin:16px 0;">View &amp; print receipt</a>
          <p style="font-size:12px;color:#64748b;margin:8px 0 0;">Save or print this receipt for your records. Link: {{receiptUrl}}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited · RC: 9398438</td>
      </tr>
    </table>
  </body>
</html>`,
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
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:400px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Agreements</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <div style="font-size:12px;margin:12px 0;line-height:18px;">{{body}}</div>
          <div style="font-size:12px;color:#64748b;margin:8px 0;">{{reference}} · {{customerName}}</div>
          <a href="{{reviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;margin:16px 0;">Review draft</a>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited · RC: 9398438</td>
      </tr>
    </table>
  </body>
</html>`,
};

const contractClient001: EmailTemplateParts = {
  subject: "{{headline}} — Stackwise",
  txt: `{{headline}}

{{body}}

Reference: {{reference}}

Review agreement: {{contractUrl}}

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:400px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <div style="font-size:12px;margin:12px 0;line-height:18px;">{{body}}</div>
          <div style="font-size:12px;color:#64748b;">Reference {{reference}}</div>
          <a href="{{contractUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;margin:16px 0;">{{ctaLabel}}</a>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited · RC: 9398438</td>
      </tr>
    </table>
  </body>
</html>`,
};

const contractFeedback001: EmailTemplateParts = {
  subject: "Client feedback on {{reference}} — Stackwise",
  txt: `{{headline}}

{{body}}

Feedback preview:
{{feedbackPreview}}

Open: {{reviewUrl}}`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:400px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <div style="font-size:12px;margin:12px 0;">{{body}}</div>
          <div style="font-size:12px;color:#64748b;background:#f8fafc;border-radius:8px;padding:12px;margin:12px 0;white-space:pre-wrap;">{{feedbackPreview}}</div>
          <a href="{{reviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;">View in admin</a>
        </td>
      </tr>
    </table>
  </body>
</html>`,
};

const contractAccepted001: EmailTemplateParts = {
  subject: "Agreement accepted {{reference}} — Stackwise",
  txt: `{{headline}}

{{body}}

Open: {{reviewUrl}}`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,sans-serif;color:#334155;">
    <table role="presentation" width="100%" style="max-width:400px;margin:0 auto;">
      <tr>
        <td style="background:#fff;border-radius:16px;padding:24px;">
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <p style="font-size:12px;line-height:18px;">{{body}}</p>
          <a href="{{reviewUrl}}" style="display:block;text-align:center;background:#541111;color:#fff;text-decoration:none;font-weight:700;border-radius:6px;padding:14px;margin-top:16px;">Open engagement</a>
        </td>
      </tr>
    </table>
  </body>
</html>`,
};

const growthOutreach001: EmailTemplateParts = {
  subject: "{{subjectLine}}",
  txt: `Hi {{displayName}},

{{bodyText}}

— Stackwise Technologies
info@stackwisetechnologies.com`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:20px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Engineering that delivers.</div>
          </div>
          <div style="font-size:12px;margin-bottom:12px;">Hi {{displayName}},</div>
          {{bodyHtml}}
          <div style="font-size:12px;margin-top:20px;border-top:1px solid #f1f5f9;padding-top:16px;">
            Best regards,<br /><strong>Stackwise Technologies</strong>
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;line-height:18px;">
          Stackwise Technologies Limited · RC: 9398438<br />
          info@stackwisetechnologies.com
        </td>
      </tr>
    </table>
  </body>
</html>`,
};

const invoiceReminderOwnerSummary001: EmailTemplateParts = {
  subject: "Stackwise: {{sentCount}} payment reminder(s) sent today",
  txt: `{{bodyText}}

Open invoices: {{paymentLinksUrl}}

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:20px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Payment reminders</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;margin-bottom:12px;">{{sentCount}} client reminder(s) sent ({{dayKey}})</div>
          {{bodyHtml}}
          <a href="{{paymentLinksUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:14px 20px;margin:20px 0 0;">Open sent invoices</a>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited</td>
      </tr>
    </table>
  </body>
</html>`,
};

const agencyAttention001: EmailTemplateParts = {
  subject: "Stackwise admin: {{itemCount}} items need attention",
  txt: `The agency overview flagged {{itemCount}} item(s):

{{bodyText}}

Open overview: {{overviewUrl}}

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:20px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Agency overview</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;margin-bottom:12px;">{{itemCount}} item(s) need attention</div>
          {{bodyHtml}}
          <a href="{{overviewUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:14px 20px;margin:20px 0 0;">Open admin overview</a>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited</td>
      </tr>
    </table>
  </body>
</html>`,
};

const contentDailyDigest001: EmailTemplateParts = {
  subject: "{{digestSubject}}",
  txt: `{{bodyText}}

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{digestSubject}}</title>
  </head>
  <body style="margin:0;padding:0;background:#eef2f6;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{{preheader}}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef2f6;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;">
            <tr>
              <td style="padding:0 0 16px;text-align:center;">
                <div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;">Daily brief</div>
              </td>
            </tr>
            <tr>
              <td style="background:#ffffff;border-radius:16px;padding:28px 24px 24px;box-shadow:0 4px 24px rgba(15,23,42,0.06);border:1px solid #e2e8f0;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;padding-bottom:18px;border-bottom:1px solid #f1f5f9;">
                  <tr>
                    <td>
                      <div style="font-size:22px;font-weight:700;color:#541111;letter-spacing:-0.02em;">Stackwise</div>
                      <div style="font-size:13px;color:#64748b;margin-top:4px;">Content calendar · {{digestSubject}}</div>
                    </td>
                  </tr>
                </table>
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
              </td>
            </tr>
            <tr>
              <td style="padding:20px 8px 0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
                Stackwise Technologies Limited<br />
                You receive this because daily digest is enabled for your admin account.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
};

const opsApproval001: EmailTemplateParts = {
  subject: "Approve: {{headline}} — Stackwise",
  txt: `{{headline}}

{{bodyText}}

Approve or deny (the link opens a confirm step; opening this email does not send anything):
{{decideUrl}}

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Needs your permission</div>
          </div>
          <div style="font-size:14px;font-weight:700;color:#541111;">{{headline}}</div>
          <div style="font-size:13px;line-height:1.5;margin:12px 0;">{{bodyHtml}}</div>
          <a href="{{decideUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;margin:16px 0;">Review and decide</a>
          <div style="font-size:12px;color:#64748b;line-height:1.45;">Opening this email does not send anything. Confirm on the next page.</div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited · RC: 9398438</td>
      </tr>
    </table>
  </body>
</html>`,
};

const deliveryPortalInvite001: EmailTemplateParts = {
  subject: "Project status — {{projectTitle}}",
  txt: `Hi {{clientName}},

Here is your read-only delivery status for {{projectTitle}}:

{{portalUrl}}

This link is private. It expires in 90 days. If you need a new link, reply to your Stackwise contact.

— Stackwise Technologies`,
  html: `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#334155;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:350px;margin:0 auto;">
      <tr>
        <td style="background:#ffffff;border-radius:16px;padding:32px 24px;">
          <div style="border-bottom:1px solid #f1f5f9;padding-bottom:24px;margin-bottom:20px;">
            <div style="font-size:20px;font-weight:700;color:#541111;">Stackwise</div>
            <div style="font-size:12px;color:#64748b;margin-top:4px;">Project delivery</div>
          </div>
          <div style="font-size:12px;margin-bottom:12px;">Hi {{clientName}},</div>
          <div style="font-size:14px;font-weight:700;color:#541111;margin-bottom:8px;">{{projectTitle}}</div>
          <div style="font-size:12px;color:#64748b;margin-bottom:16px;">Open your milestone list and status anytime — no admin login required.</div>
          <a href="{{portalUrl}}" style="display:block;text-align:center;background:#541111;color:#ffffff;text-decoration:none;font-weight:700;border-radius:6px;padding:16px 24px;margin:16px 0;">View project status</a>
          <div style="font-size:11px;color:#64748b;line-height:16px;border-top:1px solid #f1f5f9;padding-top:16px;">
            Private link — expires in 90 days. Do not forward publicly.
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:12px 2px;font-size:12px;color:#64748b;">Stackwise Technologies Limited · RC: 9398438</td>
      </tr>
    </table>
  </body>
</html>`,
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
