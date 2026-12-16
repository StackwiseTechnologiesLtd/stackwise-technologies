import { ContentCalendarBacklogPanel } from "@/components/admin/content-calendar/ContentCalendarBacklogPanel";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function ContentCalendarBacklogPage() {
  return (
    <div>
      <AdminPageHeader
        title="Prepared posts"
        description="Inventory from plans. Start work (In progress on the grid) or commit a publish date (On calendar)."
      />
      <ContentCalendarBacklogPanel />
    </div>
  );
}