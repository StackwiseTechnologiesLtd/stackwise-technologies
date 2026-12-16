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
    href: "/admin/content-calendar/backlog",
    label: "Prepared",
    description: "Script inventory — promote posts onto the calendar",
  },
];

export function contentCalendarPageTitle(pathname: string): string {
  return "Content calendar";
}