import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { createPageMetadata } from "@/lib/metadata";
import { ClientProviders } from "@/components/ClientProviders";
import { SITE_NAME } from "@/lib/content";
import "../../../styles/globals.css";
import "../../../styles/brand-document.css";
import "../../../styles/print-document.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = createPageMetadata({
  title: `Pay | ${SITE_NAME}`,
  description: `Secure invoice payment for ${SITE_NAME}. Pay by card or Mobile Money via KPay.`,
  path: "/pay",
  noIndex: true,
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#000000",
};

export default function PayCheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">
        <ClientProviders>
          <div
            className="mx-auto w-full max-w-[210mm] px-4 py-8 sm:py-10"
            style={{
              paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
              paddingTop: "max(1.5rem, env(safe-area-inset-top))",
            }}
          >
            {children}
          </div>
        </ClientProviders>
      </body>
    </html>
  );
}
