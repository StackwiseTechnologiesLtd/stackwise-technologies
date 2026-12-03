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
];

export function contentCalendarPageTitle(pathname: string): string {
  return "Content calendar";
}