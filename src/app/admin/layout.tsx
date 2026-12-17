import type { ReactNode } from "react";
import { Geist, Geist_Mono, Hedvig_Letters_Serif } from "next/font/google";
import { AdminShell } from "@/components/admin/AdminShell";
import { ClientProviders } from "@/components/ClientProviders";
import { getAdminSession } from "@/lib/auth/session";
import { userAvatarUrlForAdminEmail } from "@/lib/avatars/user-avatar.server";
import { createPageMetadata } from "@/lib/metadata";
import "../../styles/globals.css";
import "../../styles/brand-document.css";
import "../../styles/print-document.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const hedvig = Hedvig_Letters_Serif({
  variable: "--font-hedvig",
  subsets: ["latin"],
  weight: "400",
});

export const metadata = {
  ...createPageMetadata({
    title: "Admin | Stackwise Technologies",
    description:
      "Stackwise agency console — revenue, pipeline, brand portals, and client automation.",
    path: "/admin",
    noIndex: true,
  }),
  manifest: "/manifest.webmanifest",
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Stackwise",
    statusBarStyle: "black-translucent" as const,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#0a0a0c",
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getAdminSession();
  const user = session
    ? {
        email: session.email,
        avatarUrl: await userAvatarUrlForAdminEmail(session.email, { size: 72 }),
      }
    : null;

  return (
    <div
      className={`admin-shell-root ${geistSans.variable} ${geistMono.variable} ${hedvig.variable} h-full min-h-dvh overflow-clip antialiased`}
    >
      <div className="h-full min-h-dvh overflow-clip bg-background font-sans text-foreground">
        <ClientProviders>
          <AdminShell user={user}>{children}</AdminShell>
        </ClientProviders>
      </div>
    </div>
  );
}
