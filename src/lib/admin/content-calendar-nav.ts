export type ContentCalendarNavItem = {
  href: string;
  label: string;
  description: string;
};

export const contentCalendarPortalNav: ContentCalendarNavItem[] = [
  {
    href: "/admin/content-calendar",
    label: "Calendar",
    description: "Month grid, scripts, and media",
  },
  {
    href: "/admin/content-calendar/team",
    label: "Team access",
    description: "Invite editors (owners only)",
  },
];

export function contentCalendarPageTitle(pathname: string): string {
  if (pathname.startsWith("/admin/content-calendar/team")) return "Team";
  return "Content calendar";
}