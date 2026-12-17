import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { createPageMetadata } from "@/lib/metadata";
import { ClientProviders } from "@/components/ClientProviders";
import { SITE_NAME } from "@/lib/content";
import "../../styles/globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  ...createPageMetadata({
    title: `Delivery status | ${SITE_NAME}`,
    description: `Project delivery status for ${SITE_NAME} clients.`,
    path: "/delivery",
    noIndex: true,
  }),
  manifest: "/manifest-delivery.webmanifest",
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent" as const,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#0a0a0c",
};

export default function DeliveryLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`delivery-portal-root ${geistSans.variable} ${geistMono.variable} min-h-full antialiased`}
    >
      <div className="min-h-full bg-background font-sans text-foreground">
        <ClientProviders>
          <div
            className="mx-auto w-full max-w-lg px-4 py-8 sm:py-10"
            style={{
              paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
              paddingTop: "max(2rem, env(safe-area-inset-top))",
            }}
          >
            {children}
          </div>
        </ClientProviders>
      </div>
    </div>
  );
}