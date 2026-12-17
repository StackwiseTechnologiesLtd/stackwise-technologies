import { issueDeliveryPortalAccessCode } from "@/lib/agency/delivery-portal-otp";
import { sendEmail } from "@/lib/emails/sendEmail";

const VERSION = "0.0.1";

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function sendDeliveryPortalInviteEmail(params: {
  to: string;
  clientName: string;
  projectTitle: string;
  portalUrl: string;
  rawToken: string;
}): Promise<void> {
  const origin = siteUrl().replace(/\/$/, "");
  const portalUrl = params.portalUrl.startsWith("http")
    ? params.portalUrl
    : `${origin}${params.portalUrl}`;

  const accessCode = await issueDeliveryPortalAccessCode(params.rawToken);
  const portalUrlWithCode = `${portalUrl}?code=${accessCode}`;

  await sendEmail({
    to: params.to,
    template: "delivery-portal-invite",
    version: VERSION,
    metadata: {
      brandSubtitle: "Project delivery",
      clientName: params.clientName,
      projectTitle: params.projectTitle,
      portalUrl,
      portalUrlWithCode,
      accessCode,
    },
  });
}