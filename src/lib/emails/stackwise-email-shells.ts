import { STACKWISE_EMAIL } from "@/lib/emails/stackwise-email-layout";

/** Opening table structure through start of white card (interpolate placeholders after). */
export function stackwiseEmailOuterOpen(maxWidth: number, withEyebrow: boolean): string {
  const eyebrow = withEyebrow ? "{{emailEyebrowHtml}}" : "";
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body style="margin:0;padding:0;background:${STACKWISE_EMAIL.canvas};font-family:${STACKWISE_EMAIL.font};color:${STACKWISE_EMAIL.text};">
    {{emailPreheaderHtml}}
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${STACKWISE_EMAIL.canvas};padding:32px 16px;">
      <tr>
        <td align="center">
          ${eyebrow}
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:${maxWidth}px;margin:0 auto;">
            <tr>
              <td style="background:${STACKWISE_EMAIL.card};border-radius:16px;padding:28px 24px 24px;box-shadow:0 4px 24px rgba(15,23,42,0.06);border:1px solid ${STACKWISE_EMAIL.border};">`;
}

export const STACKWISE_EMAIL_OUTER_CLOSE = `              </td>
            </tr>
            <tr>
              <td style="padding:18px 8px 0;font-size:12px;line-height:1.5;color:${STACKWISE_EMAIL.footnote};text-align:center;">
                {{emailBelowCardFooter}}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;