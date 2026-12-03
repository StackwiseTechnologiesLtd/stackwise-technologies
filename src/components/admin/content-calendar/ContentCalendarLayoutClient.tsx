"use client";

import type { ReactNode } from "react";
import { ContentCalendarSubNavBar } from "@/components/admin/content-calendar/ContentCalendarSubNavBar";

export function ContentCalendarLayoutClient({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-6">
      <ContentCalendarSubNavBar />
      {children}
    </div>
  );
}