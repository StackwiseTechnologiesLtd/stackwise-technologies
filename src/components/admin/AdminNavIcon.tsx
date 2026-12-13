import type { AdminNavItem } from "@/lib/admin/nav-meta";
import type { ReactNode } from "react";

export type AdminNavIconName =
  | AdminNavItem["icon"]
  | "logout"
  | "menu"
  | "close"
  | "panel-left"
  | "edit"
  | "trash"
  | "bell";

function IconSvg({
  className = "size-[18px]",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function AdminNavIcon({
  name,
  className = "size-[18px]",
}: {
  name: AdminNavIconName;
  className?: string;
}) {
  switch (name) {
    case "home":
      return (
        <IconSvg className={className}>
          <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
          <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </IconSvg>
      );
    case "overview":
      return (
        <IconSvg className={className}>
          <rect width="7" height="9" x="3" y="3" rx="1" />
          <rect width="7" height="5" x="14" y="3" rx="1" />
          <rect width="7" height="9" x="14" y="12" rx="1" />
          <rect width="7" height="5" x="3" y="16" rx="1" />
        </IconSvg>
      );
    case "marc":
      return (
        <IconSvg className={className}>
          <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z" />
          <path d="M8 12h.01" />
          <path d="M12 12h.01" />
          <path d="M16 12h.01" />
        </IconSvg>
      );
    case "links":
      return (
        <IconSvg className={className}>
          <path d="M9 17H7A5 5 0 0 1 7 7h2" />
          <path d="M15 7h2a5 5 0 0 1 0 10h-2" />
          <path d="M8 12h8" />
        </IconSvg>
      );
    case "contracts":
      return (
        <IconSvg className={className}>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4" />
          <path d="M10 9H8" />
          <path d="M16 13H8" />
          <path d="M16 17H8" />
        </IconSvg>
      );
    case "subscription":
      return (
        <IconSvg className={className}>
          <rect width="20" height="14" x="2" y="5" rx="2" />
          <path d="M2 10h20" />
        </IconSvg>
      );
    case "withdraw":
      return (
        <IconSvg className={className}>
          <path d="M12 17V3" />
          <path d="m6 11 6 6 6-6" />
          <path d="M19 21H5" />
        </IconSvg>
      );
    case "logs":
      return (
        <IconSvg className={className}>
          <path d="M15 12h-5" />
          <path d="M15 8h-5" />
          <path d="M19 17V5a2 2 0 0 0-2-2H4" />
          <path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2" />
        </IconSvg>
      );
    case "pipeline":
      return (
        <IconSvg className={className}>
          <path d="M6 5v16" />
          <path d="M12 5v10" />
          <path d="M18 5v14" />
        </IconSvg>
      );
    case "crm":
      return (
        <IconSvg className={className}>
          <rect width="5" height="18" x="3" y="3" rx="1" />
          <rect width="5" height="12" x="9.5" y="3" rx="1" />
          <rect width="5" height="15" x="16" y="3" rx="1" />
          <circle cx="5.5" cy="9" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="7" r="1" fill="currentColor" stroke="none" />
          <circle cx="18.5" cy="10" r="1" fill="currentColor" stroke="none" />
        </IconSvg>
      );
    case "inbox":
      return (
        <IconSvg className={className}>
          <path d="M22 12h-6l-2 3H10l-2-3H2" />
          <path d="M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
        </IconSvg>
      );
    case "linkedin":
      return (
        <IconSvg className={className}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M8 11v5" />
          <path d="M8 8.5v.01" />
          <path d="M12 16v-3a2 2 0 0 1 4 0v3" />
        </IconSvg>
      );
    case "jobs":
      return (
        <IconSvg className={className}>
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <rect width="18" height="12" x="3" y="7" rx="2" />
          <path d="M3 13h18" />
        </IconSvg>
      );
    case "instagram":
      return (
        <IconSvg className={className}>
          <rect width="18" height="18" x="3" y="3" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17" cy="7" r=".75" fill="currentColor" stroke="none" />
        </IconSvg>
      );
    case "discover":
      return (
        <IconSvg className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="m16 8-2.2 5.2L8 15l5.2-2.2L16 8z" />
        </IconSvg>
      );
    case "outreach":
      return (
        <IconSvg className={className}>
          <path d="m22 2-7 20-4-9-9-4Z" />
          <path d="M22 2 11 13" />
        </IconSvg>
      );
    case "connect":
      return (
        <IconSvg className={className}>
          <path d="M8 12h8" />
          <path d="M12 8v8" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="12" r="3" />
        </IconSvg>
      );
    case "settings":
      return (
        <IconSvg className={className}>
          <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </IconSvg>
      );
    case "components":
      return (
        <IconSvg className={className}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </IconSvg>
      );
    case "brand":
      return (
        <IconSvg className={className}>
          <path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" />
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" stroke="none" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" stroke="none" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" stroke="none" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" stroke="none" />
        </IconSvg>
      );
    case "portal":
      return (
        <IconSvg className={className}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </IconSvg>
      );
    case "projects":
      return (
        <IconSvg className={className}>
          <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
          <rect width="20" height="14" x="2" y="6" rx="2" />
        </IconSvg>
      );
    case "calendar":
      return (
        <IconSvg className={className}>
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
          <path d="M8 2v4" />
          <path d="M16 2v4" />
        </IconSvg>
      );
    case "members":
      return (
        <IconSvg className={className}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </IconSvg>
      );
    case "integrations":
      return (
        <IconSvg className={className}>
          <rect width="7" height="7" x="3" y="3" rx="1.5" />
          <rect width="7" height="7" x="14" y="3" rx="1.5" />
          <rect width="7" height="7" x="3" y="14" rx="1.5" />
          <path d="M17.5 14v7M14 17.5h7" />
        </IconSvg>
      );
    case "logout":
      return (
        <IconSvg className={className}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        </IconSvg>
      );
    case "menu":
      return (
        <IconSvg className={className}>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </IconSvg>
      );
    case "close":
      return (
        <IconSvg className={className}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </IconSvg>
      );
    case "panel-left":
      return (
        <IconSvg className={className}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 3v18" />
          <path d="m14 9-3 3 3 3" />
        </IconSvg>
      );
    case "edit":
      return (
        <IconSvg className={className}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </IconSvg>
      );
    case "trash":
      return (
        <IconSvg className={className}>
          <path d="M3 6h18" />
          <path d="M8 6V4h8v2" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
        </IconSvg>
      );
    case "bell":
      return (
        <IconSvg className={className}>
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </IconSvg>
      );
    case "search":
      return (
        <IconSvg className={className}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </IconSvg>
      );
    case "funnel":
      return (
        <IconSvg className={className}>
          <path d="M4 4h16l-6 7v6l-4 2v-8z" />
        </IconSvg>
      );
    default:
      return null;
  }
}