import { listContractEngagements } from "@/lib/db/contracts";
import { listPaymentLinks } from "@/lib/db/payment-links";
import { isCheckoutTestMode } from "@/lib/payments/admin-checkout";
import { cardCheckoutProcessor, type CardProcessor } from "@/lib/payments/processor";
import type { PaymentLink } from "@/lib/payments/types";

export type InvoiceAgreementRef = {
  reference: string;
  title: string;
};

export async function loadInvoiceBoard(): Promise<{
  liveLinks: PaymentLink[];
  testLinks: PaymentLink[];
  showTest: boolean;
  agreements: Record<string, InvoiceAgreementRef>;
  cardProcessor: CardProcessor;
}> {
  const showTest = isCheckoutTestMode();
  const [liveLinks, testLinks, engagements] = await Promise.all([
    listPaymentLinks("production"),
    showTest ? listPaymentLinks("test") : Promise.resolve([]),
    listContractEngagements(),
  ]);
  const agreements: Record<string, InvoiceAgreementRef> = {};
  for (const engagement of engagements) {
    agreements[engagement.id] = {
      reference: engagement.reference,
      title: engagement.title,
    };
  }
  return {
    liveLinks,
    testLinks,
    showTest,
    agreements,
    cardProcessor: cardCheckoutProcessor(),
  };
}
