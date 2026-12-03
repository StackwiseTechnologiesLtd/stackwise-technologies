import { ContentCalendarPanel } from "@/components/admin/content-calendar/ContentCalendarPanel";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

export default async function AdminContentCalendarPage() {
  return (
    <div>
      <AdminPageHeader
        title="Content calendar"
        description="Scripts, production notes, and media by channel. Images and video use R2 in production; small files stay in the database during local dev."
      />
      <ContentCalendarPanel />
    </div>
  );
}