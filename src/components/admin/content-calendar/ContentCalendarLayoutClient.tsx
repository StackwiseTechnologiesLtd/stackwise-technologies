"use client";

import type { ReactNode } from "react";
import { ContentCalendarSubNavBar } from "@/components/admin/content-calendar/ContentCalendarSubNavBar";

export function ContentCalendarLayoutClient({
  children,
  access,
}: {
  children: ReactNode;
  access: { canManageTeam: boolean };
}) {
  return (
    <div className="min-w-0 space-y-6">
      <ContentCalendarSubNavBar access={access} />
      {children}
    </div>
  );
}