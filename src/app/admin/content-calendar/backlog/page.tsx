import { ContentCalendarBacklogPanel } from "@/components/admin/content-calendar/ContentCalendarBacklogPanel";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default function ContentCalendarBacklogPage() {
  return (
    <div>
      <AdminPageHeader
        title="Prepared posts"
        description="Prepared scripts plus missed publish dates. Reschedule by editing a row, then commit — no bulk recycle required."
      />
      <ContentCalendarBacklogPanel />
    </div>
  );
}