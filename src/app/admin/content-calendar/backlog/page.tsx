import { ContentCalendarBacklogPanel } from "@/components/admin/content-calendar/ContentCalendarBacklogPanel";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function ContentCalendarBacklogPage() {
  return (
    <div>
      <AdminPageHeader
        title="Prepared posts"
        description="Inventory from plans and drafts. Promote selected rows to show them on the calendar (status becomes On calendar)."
      />
      <ContentCalendarBacklogPanel />
    </div>
  );
}