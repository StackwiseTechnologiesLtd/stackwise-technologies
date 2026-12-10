import { listContractEngagements } from "@/lib/db/contracts";
import { listPaymentLinks } from "@/lib/db/payment-links";
import { contractStatusLabel } from "@/lib/contracts/types";
import { isCheckoutTestMode } from "@/lib/payments/admin-checkout";
import { cardCheckoutProcessor, type CardProcessor } from "@/lib/payments/processor";
import type { PaymentLink } from "@/lib/payments/types";
import { getPaystackChargeCurrencies } from "@/lib/paystack/currencies";
import { isPaystackConfigured } from "@/lib/paystack/environment";

export type InvoiceAgreementRef = {
  reference: string;
  title: string;
  customerName: string;
  customerEmail: string;
  companyName: string | null;
  statusLabel: string;
};

export async function loadInvoiceBoard(): Promise<{
  liveLinks: PaymentLink[];
  testLinks: PaymentLink[];
  showTest: boolean;
  agreements: Record<string, InvoiceAgreementRef>;
  cardProcessor: CardProcessor;
  paystackCurrencies: string[];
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
      customerName: engagement.customerName,
      customerEmail: engagement.customerEmail,
      companyName: engagement.companyName,
      statusLabel: contractStatusLabel(engagement.status),
    };
  }
  return {
    liveLinks,
    testLinks,
    showTest,
    agreements,
    cardProcessor: cardCheckoutProcessor(),
    paystackCurrencies: isPaystackConfigured() ? getPaystackChargeCurrencies() : [],
  };
}
