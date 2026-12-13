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

export const metadata = createPageMetadata({
  title: `Delivery status | ${SITE_NAME}`,
  description: `Project delivery status for ${SITE_NAME} clients.`,
  path: "/delivery",
  noIndex: true,
});

export default function DeliveryLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <ClientProviders>
          <div className="mx-auto w-full max-w-lg px-4 py-10">{children}</div>
        </ClientProviders>
      </body>
    </html>
  );
}