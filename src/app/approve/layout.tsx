import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { ClientProviders } from "@/components/ClientProviders";
import { createPageMetadata } from "@/lib/metadata";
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
  title: "Approval | Stackwise Technologies",
  description: "Approve or deny a sensitive company action.",
  path: "/approve",
  noIndex: true,
});

export default function ApproveLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <ClientProviders>
          <div className="mx-auto flex min-h-dvh w-full max-w-lg items-center px-4 py-16">
            {children}
          </div>
        </ClientProviders>
      </body>
    </html>
  );
}
