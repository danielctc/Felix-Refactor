import { DashboardLayout } from "@/components/DashboardLayout";
import { QuickStartTemplatesTable } from "@/features/admin/quick-start-templates";

export default function AdminQuickStartTemplates() {
  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <QuickStartTemplatesTable />
      </div>
    </DashboardLayout>
  );
}
